const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const docs=path.resolve(__dirname,'../../docs'),css=fs.readFileSync(path.join(docs,'assets/css/button-interaction.css'),'utf8');
test('all frontend pages include the shared button stylesheet',()=>{for(const file of fs.readdirSync(docs).filter(f=>f.endsWith('.html')))assert.match(fs.readFileSync(path.join(docs,file),'utf8'),/assets\/css\/button-interaction\.css/,file);});
test('shared primary interaction preserves contrast and prevents button text selection',()=>{assert.match(css,/-webkit-user-select:none/);assert.match(css,/:hover,:active,:focus,:focus-visible/);assert.match(css,/color:#fff!important;background:#a94e06!important/);assert.match(css,/:focus-visible/);});
