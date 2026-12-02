import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createContext,runInContext} from "node:vm";

const listeners = new Map();
const elements = new Map();
const canvas = new Proxy({}, {get:(_,key) => key === "createLinearGradient" ? () => ({addColorStop(){}}) : () => {}});
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    dataset:{}, style:{}, textContent:"", innerHTML:"", isConnected:true,
    classList:{add(){},remove(){}}, getContext:() => canvas,
    addEventListener:(name,callback) => listeners.set(`${id}:${name}`,callback),
    showModal(){this.open = true;}, close(){this.open = false;}, focus(){}
  });
  return elements.get(id);
}
const context = createContext({
  document:{getElementById:element,addEventListener:(event,callback)=>listeners.set(event,callback)},
  Path2D: class {},window:{}
});
const run = expression => runInContext(expression,context);
const html = readFileSync(new URL("../index.html",import.meta.url),"utf8");
for (const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) run(script);
const click = (action,val = "") => run(`handle("${action}","${val}");render()`);
const check = (expression,label) => assert.ok(run(expression),label);

check('state.stage === 0 && !state.done[0] && !state.ready',"initial assessment");
run('assessment.forEach(([id])=>handle("assess",id));render()');
check("state.done[0] && state.assessed.length === 6","all assessment items");
click("next");
click("answer","ties");
check("state.mistakes === 1 && state.solved.length === 0","wrong label can be retried");
run('points.forEach((point,index)=>{handle("marker",index);handle("answer",point.id)});render()');
check("state.done[1]","all seven labels");
click("next");
click("tool","hme");
check('state.attachment === "hme" && tone === "warn"',"preceptor check required");
click("plan");
click("tool","ties");
check('state.ties && tone === "warn"',"trained helper required");
click("helper");
click("tool","ties");
check("!state.ties","assisted tie removal");
click("tool","dressing");
check('state.dressing && tone === "warn"',"tube must be secured before another task");
click("tool","ties");
click("tool","dressing");
check("!state.dressing","stoma inspection");
click("tool","dressing");
click("tool","inner");
check('state.inner && tone === "warn"',"connector needs clearing");
click("tool","hme");
click("tool","inner");
check("!state.inner","liner removed");
click("tool","oxygen");
check('state.attachment === "none" && tone === "warn"',"must reinsert liner promptly");
click("tool","inner");
click("tool","valve");
check('state.attachment === "none" && tone === "warn"',"blocks valve on inflated cuff");
click("cuff");
click("tool","valve");
check('state.attachment === "none" && tone === "warn"',"blocks valve without patency clearance");
click("clearance");
click("tool","valve");
check('state.attachment === "valve"',"supervised valve attaches");
click("cuff");
check('state.cuff === "deflated" && tone === "warn"',"blocks inflation with valve");
click("tool","neb");
check('state.attachment === "valve" && tone === "warn"',"blocks combining valve and nebulizer");
click("tool","valve");
click("cuff");
const drop = listeners.get("drawing:drop");
drop({dataTransfer:{getData:()=>"oxygen"},preventDefault(){}});
check('state.attachment === "oxygen"',"drag and drop humidified oxygen");
click("tool","oxygen");
click("tool","neb");
check('state.attachment === "neb"',"nebulizer attaches");
click("tool","neb");
check("!state.done[2] && state.practised.length === 6","requires baseline restoration");
click("tool","hme");
check("state.done[2]","routine care complete");
click("next");
click("respond","0");
check('state.round === 0 && tone === "warn"',"unsafe emergency action leaves stage open");
click("respond","1");
check('viewState().emergencyHme && viewState().attachment === "emergency"',"emergency oxygen and attachment state");
click("advance-response");
click("respond","0");
check('!viewState().inner && !viewState().emergencyHme',"obstruction addressed");
click("advance-response");
click("respond","2");
click("advance-response");
click("next");
check("state.stage === 4 && state.done.every(Boolean)","successful debrief");

const uiClick = (dataset,id) => listeners.get("click")({target:{closest:()=>({dataset,id})}});
uiClick({action:"sources"});
assert.ok(element("reference-dialog").open);
uiClick({action:"tray"});
assert.ok(element("tray-dialog").open);
uiClick({action:"tray-part",val:"obturator"});
check('tray.insert === "inner"',"prevents fitting both parts");
uiClick({action:"tray-part",val:"inner"});
uiClick({action:"tray-part",val:"obturator"});
uiClick({action:"tray-part",val:"outer"});
check('!tray.outer && tray.insert === "obturator"',"off-patient parts interact");
uiClick({}, "confirm-reset");
check("state.stage === 0 && !state.done.some(Boolean) && tray.outer && !state.ready","reset");
console.log("Verified assessment, labeling, equipment and safety interlocks, drop handling, emergency decisions, debrief, references, trainer and reset.");
