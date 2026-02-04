const { buildStore } = require("./index");

(async () => {
    try {
        await buildStore();
        console.log("🎉 Vector store created successfully");
    } catch (err) {
        console.error("❌ Failed to build store:", err.message);
    }
})();
