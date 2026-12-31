const {
  withAppDelegate,
  withGradleProperties,
  withInfoPlist,
  withPodfile,
  withXcodeProject,
} = require("expo/config-plugins");

/**
 * Ensures Expo prebuild produces native projects compatible with
 * @anomaorg/arm-bindings@2.0.0 and Xcode 27 / iOS 27 SDK:
 * 1. Restricts Android ABIs to arm64-v8a (only ABI shipped in arm-bindings).
 * 2. Excludes x86_64 simulator arch on iOS (xcframework ships ios-arm64 + ios-arm64-simulator only).
 * 3. Adds UIApplicationSceneManifest + SceneDelegate for iOS 27 UIScene lifecycle compliance.
 */
module.exports = function withVeilNativeFixes(config) {
  config = withGradleProperties(config, (mod) => {
    mod.modResults = mod.modResults.filter(
      (item) => !(item.type === "property" && item.key === "reactNativeArchitectures")
    );
    mod.modResults.push({
      type: "property",
      key: "reactNativeArchitectures",
      value: "arm64-v8a",
    });
    return mod;
  });

  config = withXcodeProject(config, (mod) => {
    const project = mod.modResults;
    const configs = project.pbxXCBuildConfigurationSection();
    for (const key of Object.keys(configs)) {
      const cfg = configs[key];
      if (cfg && typeof cfg === "object" && cfg.buildSettings) {
        cfg.buildSettings['"EXCLUDED_ARCHS[sdk=iphonesimulator*]"'] = '"x86_64"';
        if (cfg.name === "Debug") {
          const defs = Array.isArray(cfg.buildSettings.GCC_PREPROCESSOR_DEFINITIONS)
            ? cfg.buildSettings.GCC_PREPROCESSOR_DEFINITIONS
            : ['"DEBUG=1"', '"$(inherited)"'];
          if (!defs.some((d) => String(d).includes("REACT_NATIVE_PRODUCTION"))) {
            cfg.buildSettings.GCC_PREPROCESSOR_DEFINITIONS = [
              ...defs,
              '"REACT_NATIVE_PRODUCTION=1"',
            ];
          }
        }
      }
    }
    return mod;
  });

  config = withPodfile(config, (mod) => {
    const marker = "REACT_NATIVE_PRODUCTION=1";
    if (!mod.modResults.contents.includes(marker)) {
      const hook = `
    # Align source-built Fabric C++ pods (e.g. RNGestureHandler) with prebuilt React.xcframework ABI
    if ENV['RCT_USE_PREBUILT_RNCORE'] == '1'
      installer.pods_project.targets.each do |target|
        target.build_configurations.each do |bc|
          next unless bc.name == 'Debug'
          defs = bc.build_settings['GCC_PREPROCESSOR_DEFINITIONS'] || ['$(inherited)', 'COCOAPODS=1']
          defs = [defs] if defs.is_a?(String)
          unless defs.any? { |d| d.include?('REACT_NATIVE_PRODUCTION') }
            bc.build_settings['GCC_PREPROCESSOR_DEFINITIONS'] = defs + ['REACT_NATIVE_PRODUCTION=1']
          end
        end
      end
    end`;
      mod.modResults.contents = mod.modResults.contents.replace(
        /:ccache_enabled => ccache_enabled\?\(podfile_properties\),\s*\)/,
        (match) => `${match}\n${hook}`
      );
    }
    return mod;
  });

  config = withInfoPlist(config, (mod) => {
    mod.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: "Default Configuration",
            UISceneDelegateClassName: "$(PRODUCT_MODULE_NAME).SceneDelegate",
          },
        ],
      },
    };
    return mod;
  });

  config = withAppDelegate(config, (mod) => {
    let contents = mod.modResults.contents;
    if (!contents.includes("class SceneDelegate")) {
      contents = contents.replace(
        /#if os\(iOS\) \|\| os\(tvOS\)\s+window = UIWindow\(frame: UIScreen\.main\.bounds\)\s+factory\.startReactNative\(\s+withModuleName: "main",\s+in: window,\s+launchOptions: launchOptions\)\s+#endif/,
        "// Window initialization moved to SceneDelegate for iOS 27 UIScene lifecycle"
      );
      contents = contents.replace(
        "return super.application(application, didFinishLaunchingWithOptions: launchOptions)\n  }",
        `return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  public func application(
    _ application: UIApplication,
    configurationForConnecting connectingSceneSession: UISceneSession,
    options: UIScene.ConnectionOptions
  ) -> UISceneConfiguration {
    let config = UISceneConfiguration(name: "Default Configuration", sessionRole: connectingSceneSession.role)
    config.delegateClass = SceneDelegate.self
    return config
  }`
      );
      contents += `

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else { return }
    guard let appDelegate = UIApplication.shared.delegate as? AppDelegate else { return }
    let window = UIWindow(windowScene: windowScene)
    self.window = window
    appDelegate.window = window
    appDelegate.reactNativeFactory?.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: nil
    )
  }
}
`;
      mod.modResults.contents = contents;
    }
    return mod;
  });

  return config;
};
