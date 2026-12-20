// Node's "execFileSync": runs another program and waits for it to finish
const { execFileSync } = require('node:child_process');
// Node module to find the user's home folder
const os = require('node:os');
// Node module to build file paths
const path = require('node:path');

// Python that has the signing tool (castlabs-evs) installed; the EVS_PYTHON variable can override it
const PYTHON = process.env.EVS_PYTHON ?? path.join(os.homedir(), '.venvs', 'evs', 'Scripts', 'python.exe');

// electron-builder calls this function and passes it the packaging details
module.exports = async (context) => {
  // Only Windows needs this signature; it does not exist on Linux
  if (context.electronPlatformName !== 'win32') return;
  // Runs a tool command on the folder that holds Encore.exe;
  // "--no-ask" = if the account is missing, fail instead of waiting; "inherit" = show its messages here
  const evs = (command) => execFileSync(PYTHON, ['-m', 'castlabs_evs.vmp', '--no-ask', command, context.appOutDir], { stdio: 'inherit' });
  // Requests the signature; if it fails, everything stops and no unsigned installer is created
  evs('sign-pkg');
  // Checks that the signature is valid
  evs('verify-pkg');
// End of the function
};
