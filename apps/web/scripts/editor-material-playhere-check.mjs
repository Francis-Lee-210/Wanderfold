import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { copyFile, unlink, rm } from 'node:fs/promises'
const root=resolve(process.env.MAP_REPOSITORY_ROOT ?? fileURLToPath(new URL('../../..',import.meta.url)))
const {runSuite,twoFrames,inspector,exportMap}=await import(pathToFileURL(root+'/apps/web/scripts/map-browser-utils.mjs'))
const {blankMap,component}=await import(pathToFileURL(root+'/apps/web/scripts/map-browser-fixtures.mjs'))
const kinds=['rockfall','blizzard','climbWall','piton','fallZone']
const scenarios=['alpine-rain','alpine-snow','alpine-storm','alpine-cliff'].map(theme=>({
  name:theme+'-selected-and-playhere',fixture(contracts){
    const map=blankMap(contracts,32,18,'Five confirmed material fixture');map.assetPackId='alpine-gouache-v1';map.themeId=theme
    for(let x=0;x<32;x++)map.terrain[16*32+x]='solid'
    map.entities=[component(contracts,'playerSpawn','start',2,15),component(contracts,'goal','goal',29,15)]
    for(const [i,kind]of kinds.entries()){
      const source=contracts.COMPONENTS[kind].sources[0],binding=source?'input-'+source:null
      if(source&&!map.channels.some(c=>c.id===binding))map.channels.push({id:binding,source,fallback:contracts.CHANNELS[source].fallback})
      map.entities.push(component(contracts,kind,kind,5+i*4,2,{width:contracts.COMPONENTS[kind].width[0],height:Math.min(8,contracts.COMPONENTS[kind].height[2]),binding,activation:source?{x:2,y:14,width:3,height:2}:null}))
    }
    return contracts.parseLevelV2(map,'playable')
  },async run(ctx){
    const {page,contracts,source,result}=ctx
    const list=inspector(page).locator('.entity-list')
    if(!await list.evaluate(node=>node.open))await list.locator('summary').click()
    for(const kind of kinds){await list.getByRole('button',{name:new RegExp(contracts.COMPONENTS[kind].label)}).click();await inspector(page).getByRole('heading',{name:contracts.COMPONENTS[kind].label,exact:true}).waitFor();await twoFrames(page)}
    result.selectedKinds=kinds
    const play=page.getByRole('button',{name:'On this computer',exact:true});if(!await play.isVisible())await page.getByText('Play',{selector:'summary',exact:true}).click();await play.click()
    const dialog=page.getByRole('dialog',{name:source.title,exact:true});await dialog.locator('canvas[aria-label^="Playable level."]').waitFor()
    await page.waitForFunction(()=>window.__mapBridge?.last!=null);await twoFrames(page)
    result.runtime=await page.evaluate(()=>({starts:window.__mapBridge.starts,last:window.__mapBridge.last}))
    assert.equal(result.runtime.starts.at(-1).entityCount,7);assert.equal(result.runtime.last.error,undefined)
    await dialog.screenshot({path:ctx.path('playhere-loaded.png')})
    await dialog.getByRole('button',{name:/^Return to editor/}).click();await twoFrames(page)
    assert.deepEqual(await exportMap(page),source)
    result.scope='Selected all five in actual Workshop, then rendered them together on this computer with production compiled Dart state. This confirms no same missing-sign crash; it does not verify gameplay of these mechanisms.'
  }
}))
process.env.MAP_REPOSITORY_ROOT=root
process.env.MAP_EVIDENCE_DIRECTORY ??= root+'/docs/evidence/2026-10-01-issue87/materials/playhere'
const report=await runSuite('editor-materials-playhere',scenarios,['apps/web/src/editor/view/map-renderer.ts','apps/web/src/desktop-playtest/renderer.ts','apps/web/src/desktop-playtest/alpine-fallback.ts'])
// runSuite closes its owned Vite server before returning. Its transient cache
// is generated test machinery and does not belong in the archived evidence.
await rm(resolve(process.env.MAP_EVIDENCE_DIRECTORY,'.vite-cache'),{recursive:true,force:true})
if(report.status==='passed'){
  // Keep the complete JSON matrix and three representative runtime images.
  // Each runSuite case also generates a final editor shot; these are redundant.
  const evidence=process.env.MAP_EVIDENCE_DIRECTORY
  for(const [browser,theme]of [['chromium','alpine-rain'],['chromium','alpine-snow'],['webkit','alpine-storm']]){
    await copyFile(`${evidence}/${browser}/${theme}-selected-and-playhere/playhere-loaded.png`,`${evidence}/${browser}-${theme}.png`)
  }
  for(const browser of ['chromium','webkit'])for(const scenario of scenarios)for(const image of ['final.png','playhere-loaded.png']){
    await unlink(`${evidence}/${browser}/${scenario.name}/${image}`)
  }
}
console.log(JSON.stringify({status:report.status,cases:report.results.length}));if(report.status!=='passed')process.exitCode=1
