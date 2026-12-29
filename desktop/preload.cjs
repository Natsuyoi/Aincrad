const { contextBridge, ipcRenderer } = require("electron");
const methods = [
  "deleteArchived","planMember",

  "recruit", "organize",
  "dispatch",
  "flows",
  "startFlow",
  "control",
  "locate",
  "preview",
  "muse",
  "executable",
  "safety",
  "extensions",
  "projectTool",
  "memory",
  "load",
  "save",
  "folder",
  "avatar",
  "models",
  "provider",
  "remove",
  "ask",
  "stop",
  "openFolder",
];
contextBridge.exposeInMainWorld(
  "desk",
  Object.fromEntries(
    methods.map((k) => [
      k,
      async (x) => {
        const { value, error } = await ipcRenderer.invoke("desk:" + k, x);
        if (error) throw Error(error);
        return value;
      },
    ]),
  ),
);
contextBridge.exposeInMainWorld("phase", {
  listen: (fn) => {
    const cb = (_, x) => fn(x);
    ipcRenderer.on("desk:stage", cb);
    return () => ipcRenderer.removeListener("desk:stage", cb);
  },
});

contextBridge.exposeInMainWorld("petEnabled",process.argv.includes("--aincrad-pet"));
