// Everything that may change later is here. The pages read it when they open.
window.SITE = {
  name: "Mindspeck",
  source: "https://github.com/goonsn/mindspeck",
  windows: "https://github.com/goonsn/mindspeck/releases/latest/download/Mindspeck-Setup.exe",
  android: "https://github.com/goonsn/mindspeck/releases/latest/download/Mindspeck.apk",
  // mac is for Apple chips (M1 and newer), macIntel for older ones.
  mac: "https://github.com/goonsn/mindspeck/releases/latest/download/Mindspeck-mac-arm64.dmg",
  macIntel: "https://github.com/goonsn/mindspeck/releases/latest/download/Mindspeck-mac-x64.dmg",
  // The version that is out and how big each download is. Change these with every release, in index.html too, and add the news to new.html.
  version: "1.7.10",
  sizes: { windows: "139 MB", android: "28 MB", mac: "145 MB", macIntel: "152 MB" },
};
