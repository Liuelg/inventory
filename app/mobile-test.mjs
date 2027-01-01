// Builds "IMS Test", a phone app for a test server. It installs next to the
// real app and is the only build that may use plain http.
//   npm run mobile:test -- http://165.232.32.216:8090
import { execSync } from "node:child_process"
import { copyFileSync, existsSync, mkdirSync } from "node:fs"

const address = process.argv[2]?.replace(/\/+$/, "")
if (!/^https?:\/\/\S+$/.test(address ?? "")) {
  console.error(
    "Usage: npm run mobile:test -- http://address-of-the-test-server"
  )
  process.exit(1)
}

const studioJava = "C:/Program Files/Android/Android Studio/jbr"
const env = {
  ...process.env,
  VITE_API_URL: address,
  MOBILE_TEST: "1",
  ...(existsSync(studioJava) && { JAVA_HOME: studioJava }),
}
const run = (command, options = {}) =>
  execSync(command, { stdio: "inherit", env, ...options })

// Not in the build folder: Android empties that when the app id changes
const apks = "android/apk"
try {
  run("npx vite build --mode mobile --outDir dist-mobile")
  run("npx cap sync android")
  const gradle = process.platform === "win32" ? ".\\gradlew.bat" : "./gradlew"
  run(`${gradle} assembleDebug -PtestApp -q`, { cwd: "android" })
  mkdirSync(apks, { recursive: true })
  copyFileSync(
    "android/app/build/outputs/apk/debug/app-debug.apk",
    `${apks}/IMS-Test.apk`
  )
} finally {
  // Otherwise the next real app would be built for the test server
  const real = { ...process.env }
  execSync("npm run mobile:sync", { stdio: "ignore", env: real })
}
console.log(`\nReady: app/${apks}/IMS-Test.apk, connects to ${address}`)
