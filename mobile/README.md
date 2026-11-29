# تطبيق مسعد بابا (Android و iOS)

التطبيق نسخة Capacitor بتفتح الموقع الحقيقي `https://mosaadbaba.com`، وفوقه مزايا تطبيق فعلية:

- إشعارات Push (تحديث حالة الطلب)
- زرار الرجوع في أندرويد
- روابط المنتجات تفتح التطبيق
- شاشة "مفيش إنترنت"
- شاشة بداية وأيقونة

أي تعديل على الموقع بيظهر في التطبيق على طول، ومش محتاج تحديث على المتجر. التحديث مطلوب بس لو غيرت حاجة هنا في فولدر `mobile/`، زي الأيقونة أو الإعدادات أو plugin جديد.

| الحاجة | القيمة |
|---|---|
| App ID / Bundle ID | `com.mosaadbaba.app` |
| اسم التطبيق | مسعد بابا |
| الصفحة اللي بيفتح عليها | `https://mosaadbaba.com/ar` (الموقع بيحوّل للسعودية حسب البلد) |

## اللي محتاجه على الجهاز

- **أندرويد:** Android Studio (فيه Java و SDK). ينفع على Windows.
- **iOS:** جهاز Mac عليه Xcode. **مينفعش تعمل build لـ iOS على Windows.**
- Node.js

```bash
cd mobile
npm install
npx cap sync
```

## 1) Firebase (للإشعارات على أندرويد و iOS)

1. اعمل مشروع على https://console.firebase.google.com
2. **Android app:** ضيف تطبيق أندرويد بـ package `com.mosaadbaba.app`، ونزّل `google-services.json` وحطه في `mobile/android/app/`.
3. **iOS app:** ضيف تطبيق iOS بـ Bundle ID `com.mosaadbaba.app`، ونزّل `GoogleService-Info.plist` وضيفه في Xcode جوه `App/App`.
4. **مفتاح APNs:** من developer.apple.com اعمل APNs Auth Key (.p8)، وارفعه في Firebase ← Project settings ← Cloud Messaging.
5. **مفتاح السيرفر:** من Firebase ← Project settings ← Service accounts ← Generate new private key. حط محتوى ملف الـ JSON كله في متغير بيئة على Vercel:

   ```
   FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"...", ...}
   ```

   من غيره الموقع بيشتغل عادي، بس مفيش إشعارات بتتبعت.
6. **تفعيل التسجيل في التطبيق:** بعد ما تحط `google-services.json` وتعمل build جديد، ضيف على Vercel:

   ```
   NEXT_PUBLIC_PUSH_ENABLED=true
   ```

   ما تفعّلوش قبل كده، لأن تسجيل الإشعارات من غير Firebase بيقفل التطبيق على أندرويد.

> الملفين `google-services.json` و `GoogleService-Info.plist` في `.gitignore`، فما بيترفعوش على git.

### iOS: تحويل توكن Apple لتوكن Firebase

على iOS، الـ plugin بيرجّع توكن APNs، والسيرفر محتاج توكن FCM. على الـ Mac:

1. في Xcode: File ← Add Package Dependencies ← `https://github.com/firebase/firebase-ios-sdk`، واختار **FirebaseMessaging**.
2. عدّل `ios/App/App/AppDelegate.swift`:

```swift
import FirebaseCore
import FirebaseMessaging

// جوه application(_:didFinishLaunchingWithOptions:)
FirebaseApp.configure()

func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
    Messaging.messaging().apnsToken = deviceToken
    Messaging.messaging().token { token, _ in
        NotificationCenter.default.post(
            name: .capacitorDidRegisterForRemoteNotifications,
            object: token ?? "")
    }
}

func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
    NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
}
```

## 2) الروابط المباشرة (روابط المنتجات تفتح التطبيق)

ضيف متغيرين على Vercel، وبعدها اعمل redeploy:

| المتغير | منين |
|---|---|
| `ANDROID_CERT_SHA256` | Play Console ← التطبيق ← Setup ← App signing ← SHA-256 certificate fingerprint |
| `APPLE_TEAM_ID` | developer.apple.com ← Membership ← Team ID |

اتأكد إنهم شغالين:

- https://mosaadbaba.com/.well-known/assetlinks.json
- https://mosaadbaba.com/.well-known/apple-app-site-association

## 3) أندرويد ← Google Play

```bash
cd mobile
npx cap open android
```

1. من Android Studio: Build ← Generate Signed Bundle / APK ← Android App Bundle.
2. اعمل keystore جديد. **احتفظ بالملف وكلمة السر في مكان آمن**، لأنك لو ضيّعتهم مش هتقدر تحدّث التطبيق تاني.
3. ارفع ملف `.aab` على Play Console.
4. فعّل Play App Signing، وانسخ الـ SHA-256 لـ `ANDROID_CERT_SHA256`.

قبل المراجعة:
- لو حساب Google شخصي جديد: لازم اختبار مغلق مع 12 مختبر لمدة 14 يوم قبل الإنتاج. حساب الشركة مش محتاج ده.
- املا Data safety: بيتجمع الاسم والتليفون والعنوان والإيميل، والإشعارات.
- رابط سياسة الخصوصية: `https://mosaadbaba.com/ar/policies`

## 4) iOS ← App Store (على Mac)

```bash
cd mobile
npx cap open ios
```

1. في Xcode، Signing & Capabilities: اختار الـ Team، واتأكد إن **Push Notifications** و **Associated Domains** ظاهرين. المفاتيح موجودة في `App/App.entitlements`.
2. Product ← Archive ← Distribute App ← App Store Connect.
3. في App Store Connect: الصور، والوصف، وسياسة الخصوصية، وApp Privacy.

### عشان المراجعة تعدّي

- **بند 4.2 (التطبيق مش مجرد موقع):** اذكر في ملاحظات المراجعة الإشعارات وفتح الروابط في التطبيق وشاشة عدم الاتصال.
- **حذف الحساب (بند 5.1.1):** موجود في صفحة الحساب ← "حذف حسابي".
- **حساب تجريبي:** اعمل حساب عميل للمراجع، وحط الإيميل وكلمة السر في App Review Information.

## تحديث التطبيق

- **تعديل على الموقع:** مش محتاج حاجة، بيظهر على طول.
- **تعديل في `mobile/`:** `npx cap sync`، وزوّد رقم النسخة، وارفع build جديد.
  - أندرويد: `versionCode` و `versionName` في `android/app/build.gradle`.
  - iOS: Version و Build في Xcode.
- **تغيير الأيقونة:** حط صورة جديدة 1024×1024 في `resources/icon.png` و `resources/splash.png`، وشغّل `npm run assets`.
