// electron-builder `afterPack` hook for builds made without `--signed`.
//
// macOS ties keychain and network permissions to an app's signature. Without a
// certificate every build looks like a new app and asks again, so sign with the
// developer's own certificate when there is one. It runs before the DMG and ZIP
// are made. This is for this machine only, not for distributing the app.
import { execFileSync } from "node:child_process";
import { join } from "node:path";

/** `NOX_SIGN_IDENTITY`, else the first "Apple Development" certificate in the keychain. */
function findIdentity() {
  if (process.env.NOX_SIGN_IDENTITY) return process.env.NOX_SIGN_IDENTITY;
  const list = execFileSync("security", ["find-identity", "-v", "-p", "codesigning"], {
    encoding: "utf8",
  });
  return /\b([0-9A-F]{40}) "Apple Development: /.exec(list)?.[1];
}

export default function signLocalMac({ electronPlatformName, appOutDir, packager }) {
  if (electronPlatformName !== "darwin") return;
  const identity = findIdentity();
  if (!identity) {
    console.log("[desktop-artifact] No Apple Development certificate found; the app stays unsigned.");
    return;
  }
  const app = join(appOutDir, `${packager.appInfo.productFilename}.app`);
  execFileSync("codesign", ["--force", "--deep", "--sign", identity, app], { stdio: "inherit" });
  execFileSync("codesign", ["--verify", "--deep", app], { stdio: "inherit" });
  console.log("[desktop-artifact] Signed with your development certificate.");
}
