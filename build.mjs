import {readFileSync, writeFileSync} from "node:fs";
import {Script} from "node:vm";

const file = name => new URL(`src/${name}`,import.meta.url);
let html = readFileSync(file("shell.html"),"utf8");
for (const [placeholder,name] of Object.entries({
  STYLE:"design.css", CONTENT:"content.js", FIGURE:"figure.js", GAME:"game.js"
})) {
  const contents = readFileSync(file(name),"utf8");
  if (name.endsWith(".js")) new Script(contents,{filename:name});
  html = html.replace(`/* ${placeholder} */`,() => contents);
}
writeFileSync(new URL("index.html",import.meta.url),html);
