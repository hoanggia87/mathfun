import ExpoModulesCore

/// Kho key-value iCloud (Apple ID đang đăng nhập), giống Cửu Chương Vui.
/// Chưa đăng nhập iCloud thì kho vẫn hoạt động nhưng chỉ lưu trên máy.
public class ICloudKVModule: Module {
  private var observer: NSObjectProtocol?
  private var store: NSUbiquitousKeyValueStore { NSUbiquitousKeyValueStore.default }

  public func definition() -> ModuleDefinition {
    Name("ICloudKV")

    Events("onChange")

    /// Có đang đăng nhập iCloud không (chỉ để hiển thị).
    Function("isSignedIn") { () -> Bool in
      FileManager.default.ubiquityIdentityToken != nil
    }

    Function("getString") { (key: String) -> String? in
      self.store.string(forKey: key)
    }

    Function("setString") { (key: String, value: String) in
      self.store.set(value, forKey: key)
    }

    Function("synchronize") { () -> Bool in
      self.store.synchronize()
    }

    OnStartObserving {
      self.observer = NotificationCenter.default.addObserver(
        forName: NSUbiquitousKeyValueStore.didChangeExternallyNotification,
        object: self.store,
        queue: .main
      ) { [weak self] note in
        let reason = note.userInfo?[NSUbiquitousKeyValueStoreChangeReasonKey] as? Int ?? -1
        let keys = note.userInfo?[NSUbiquitousKeyValueStoreChangedKeysKey] as? [String] ?? []
        self?.sendEvent("onChange", ["reason": reason, "keys": keys])
      }
      self.store.synchronize()
    }

    OnStopObserving {
      if let observer = self.observer {
        NotificationCenter.default.removeObserver(observer)
      }
      self.observer = nil
    }
  }
}
