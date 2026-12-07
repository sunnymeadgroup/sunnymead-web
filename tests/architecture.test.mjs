import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
function files(dir){return fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):/\.(?:m?js)$/.test(e.name)?[path.join(dir,e.name)]:[]):[]}
test('application modules resolve locally without circular imports',()=>{
 const graph=new Map();
 for(const file of ['src','public','functions','admin/scripts','scripts'].flatMap(d=>files(path.join(root,d)))){
  const source=fs.readFileSync(file,'utf8'),edges=[];
  for(const match of source.matchAll(/(?:import|export)\s+(?:[^;]*?\s+from\s*)?['"](\.[^'"]+)['"]/g)){
   const target=path.resolve(path.dirname(file),match[1].split(/[?#]/)[0]);assert.ok(fs.existsSync(target),'Missing import '+path.relative(root,target));edges.push(target);
  }graph.set(file,edges);
 }
 const done=new Set(),active=new Set();function visit(file){assert.ok(!active.has(file),'Circular import: '+path.relative(root,file));if(done.has(file))return;active.add(file);for(const next of graph.get(file)||[])visit(next);active.delete(file);done.add(file)}
 for(const file of graph.keys())visit(file);
});
