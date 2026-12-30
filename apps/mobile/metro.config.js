const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, "../..");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(projectRoot);

// Required by @anomaorg/arm-bindings web entry (imports index_bg.wasm as asset)
config.resolver.assetExts.push("wasm");

config.watchFolders = [monorepoRoot, path.resolve(monorepoRoot, "anoma-app-sdk")];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(monorepoRoot, "node_modules"),
];

module.exports = config;
