import AuthenticationServices
import Capacitor
import GoogleSignIn
import StoreKit
import UIKit

class StreakViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        #if !DEBUG
        guard Bundle.main.url(forResource: "release-ready", withExtension: "json", subdirectory: "public") != nil else {
            let error = UILabel(frame: view.bounds)
            error.textAlignment = .center
            error.text = "Release configuration missing."
            error.backgroundColor = .systemBackground
            view.addSubview(error)
            return
        }
        #endif
        bridge?.registerPluginInstance(StreakPlugin())
    }
}

@objc(StreakPlugin)
public class StreakPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "StreakPlugin"
    public let jsName = "StreakNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "google", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "apple", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "logout", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "price", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pending", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finish", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "manage", returnType: CAPPluginReturnPromise)
    ]
    private var signInCall: CAPPluginCall?
    private var presentationWindow: UIWindow?
    private var observer: Task<Void, Never>?
    private var productID: String { (Bundle.main.bundleIdentifier ?? "") + ".pro.monthly" }

    public override func load() {
        observer = Task { [weak self] in
            for await update in StoreKit.Transaction.updates {
                if case .verified(let tx) = update, tx.productID == self?.productID {
                    self?.notifyListeners("storeChanged", data: [:], retainUntilConsumed: true)
                }
            }
        }
    }
    deinit { observer?.cancel() }

    @objc func google(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController,
                  let client = Bundle.main.object(forInfoDictionaryKey: "GIDClientID") as? String,
                  client.hasSuffix(".apps.googleusercontent.com") else {
                call.reject("Configure the iOS Google client first."); return
            }
            GIDSignIn.sharedInstance.signIn(withPresenting: vc) { result, _ in
                guard let token = result?.user.idToken?.tokenString else {
                    call.reject("Google sign-in canceled."); return
                }
                call.resolve(["token": token])
            }
        }
    }
    @objc func logout(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            GIDSignIn.sharedInstance.signOut()
            call.resolve()
        }
    }
    @objc func apple(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.signInCall == nil, let nonce = call.getString("nonce"),
                  let window = self.bridge?.viewController?.view.window else {
                call.reject("Sign-in unavailable."); return
            }
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.email]
            request.nonce = nonce
            self.signInCall = call
            self.presentationWindow = window
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            controller.performRequests()
        }
    }
    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return presentationWindow ?? UIWindow()
    }
    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        defer { signInCall = nil; presentationWindow = nil }
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let token = credential.identityToken.flatMap({ String(data: $0, encoding: .utf8) }),
              let code = credential.authorizationCode.flatMap({ String(data: $0, encoding: .utf8) }) else {
            signInCall?.reject("Missing Apple identity."); return
        }
        signInCall?.resolve(["token": token, "code": code])
    }
    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        signInCall?.reject("Apple sign-in canceled.")
        signInCall = nil
        presentationWindow = nil
    }

    @objc func price(_ call: CAPPluginCall) {
        Task {
            do {
                guard let plan = try await Product.products(for: [productID]).first else { call.reject("Product unavailable."); return }
                call.resolve(["price": plan.displayPrice])
            } catch { call.reject("Price unavailable.") }
        }
    }
    @objc func purchase(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                guard let token = UUID(uuidString: call.getString("token") ?? ""),
                      let plan = try await Product.products(for: [productID]).first else {
                    call.reject("The subscription is unavailable."); return
                }
                let outcome = try await plan.purchase(options: [.appAccountToken(token)])
                switch outcome {
                case .success(let result):
                    guard case .verified(let tx) = result else { call.reject("Unverified purchase."); return }
                    call.resolve(["state":"purchased","signed":result.jwsRepresentation,"id":String(tx.id)])
                case .pending: call.resolve(["state":"pending"])
                case .userCancelled: call.resolve(["state":"canceled"])
                @unknown default: call.reject("Unknown purchase status.")
                }
            } catch { call.reject("Purchase unavailable.") }
        }
    }
    private func collect(_ call: CAPPluginCall, sync: Bool) {
        Task {
            if sync {
                do { try await AppStore.sync() } catch { call.reject("Restore canceled."); return }
            }
            var items = [String: [String:String]]()
            func add(_ result: VerificationResult<StoreKit.Transaction>) {
                if case .verified(let tx) = result, tx.productID == productID {
                    items[String(tx.id)] = ["signed":result.jwsRepresentation,"id":String(tx.id)]
                }
            }
            for await v in StoreKit.Transaction.unfinished { add(v) }
            for await v in StoreKit.Transaction.currentEntitlements { add(v) }
            call.resolve(["items": Array(items.values)])
        }
    }
    @objc func restore(_ call: CAPPluginCall) { collect(call, sync: true) }
    @objc func pending(_ call: CAPPluginCall) { collect(call, sync: false) }
    // Only finish after the server has verified the account binding and stored access.
    @objc func finish(_ call: CAPPluginCall) {
        Task {
            for await result in StoreKit.Transaction.unfinished {
                if case .verified(let tx) = result, tx.productID == productID, String(tx.id) == call.getString("id") {
                    await tx.finish()
                }
            }
            call.resolve()
        }
    }
    @objc func manage(_ call: CAPPluginCall) {
        Task { @MainActor in
            guard let scene = self.bridge?.viewController?.view.window?.windowScene else { call.reject("No scene."); return }
            do { try await AppStore.showManageSubscriptions(in: scene); call.resolve() }
            catch { call.reject("Could not open subscription settings.") }
        }
    }
}
