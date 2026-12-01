// One command to build the Docket Android APK:
//   1. render the logo into icons, splash screens and the offline page (make-android-assets.mjs)
//   2. generate Android launcher icons and splash screens (@capacitor/assets)
//   3. copy config and pages into the Android project (cap sync)
//   4. build a debug APK with Gradle and copy it to dist/Docket.apk
//
// Usage: npm run android:apk        (CAP_SERVER_URL=https://... to target another deployment)
// Needs the Android SDK and a JDK 21 (Android Studio's bundled JDK is found automatically).
import { execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir, platform } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const isWin = platform() === "win32";
const env = { ...process.env };

const run = (cmd, cwd = root) => {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { cwd, stdio: "inherit", env });
};

function javaMajor(javaHome) {
  const release = join(javaHome, "release");
  if (!existsSync(release)) return 0;
  const m = readFileSync(release, "utf8").match(/JAVA_VERSION="(\d+)/);
  return m ? Number(m[1]) : 0;
}

// Gradle 8.14 runs on JDK 17-24; Capacitor 8 compiles for Java 21. Prefer Android Studio's bundled JDK.
const studioJdks = isWin
  ? [join(process.env.ProgramFiles ?? "C:\\Program Files", "Android", "Android Studio", "jbr")]
  : platform() === "darwin"
    ? ["/Applications/Android Studio.app/Contents/jbr/Contents/Home"]
    : ["/opt/android-studio/jbr", join(homedir(), "android-studio", "jbr")];
const current = env.JAVA_HOME ? javaMajor(env.JAVA_HOME) : 0;
if (!(current >= 21 && current <= 24)) {
  const jdk = studioJdks.find((p) => javaMajor(p) >= 21 && javaMajor(p) <= 24);
  if (!jdk) {
    console.error("Need a JDK 21-24. Install Android Studio or set JAVA_HOME to a JDK 21.");
    process.exit(1);
  }
  env.JAVA_HOME = jdk;
}

if (!env.ANDROID_HOME) {
  const sdk = isWin
    ? join(process.env.LOCALAPPDATA ?? "", "Android", "Sdk")
    : platform() === "darwin"
      ? join(homedir(), "Library", "Android", "sdk")
      : join(homedir(), "Android", "Sdk");
  if (!existsSync(sdk)) {
    console.error("Android SDK not found. Install it with Android Studio or set ANDROID_HOME.");
    process.exit(1);
  }
  env.ANDROID_HOME = sdk;
}
console.log(`JAVA_HOME=${env.JAVA_HOME}\nANDROID_HOME=${env.ANDROID_HOME}`);

run("node scripts/make-android-assets.mjs");
run(
  'npx capacitor-assets generate --android --iconBackgroundColor "#fbeff3" --iconBackgroundColorDark "#fbeff3" ' +
    '--splashBackgroundColor "#fbeff3" --splashBackgroundColorDark "#15131d"',
);
run("npx cap sync android");
// Absolute path: Windows may be set to not run programs from the current directory by bare name.
const androidDir = join(root, "android");
run(`"${join(androidDir, isWin ? "gradlew.bat" : "gradlew")}" assembleDebug`, androidDir);

const apk = join(root, "android", "app", "build", "outputs", "apk", "debug", "app-debug.apk");
mkdirSync(join(root, "dist"), { recursive: true });
const out = join(root, "dist", "Docket.apk");
copyFileSync(apk, out);
console.log(`\nAPK ready: ${out}`);
