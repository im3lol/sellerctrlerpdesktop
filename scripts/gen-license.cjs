#!/usr/bin/env node
/**
 * Generate a SellerCtrl Desktop activation code.
 * Run: node scripts/gen-license.cjs
 *
 * Keep this script SECRET — anyone with it can generate valid codes.
 */

const { createHmac } = require("node:crypto");

const PRODUCT_SECRET = "SC_DESK_K7mNpXvRtWyZb_2025_SELLERCTRL_OFFLINE";

function generate() {
  const raw = createHmac("sha256", PRODUCT_SECRET).update("SELLERCTRL-DESKTOP-ACTIVATE").digest("hex").slice(0, 32).toUpperCase();
  return raw.match(/.{1,8}/g).join("-");
}

const code = generate();
console.log("\n=== SellerCtrl Desktop Activation Code ===\n");
console.log(" ", code);
console.log("\nShare this code with the customer to activate their installation.\n");
