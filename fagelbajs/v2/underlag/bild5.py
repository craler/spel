exec(open('/tmp/claude-0/s/990365090746/scratchpad/lab/visual/patch1.py').read().split('# ----------------------------------------------------------------')[0])
sub('gl.js',[
("mix(uGroundCol*1.15,uSkyCol*1.15,n.y*.5+.5)*(.26+.74*vis)","mix(uGroundCol*1.3,uSkyCol*1.35,n.y*.5+.5)*(.32+.68*vis)"),
(" if(uFast>1.5)return 1.; // Snabbast: no shadows at all\n",""),
("gl.bindTexture(gl.TEXTURE_2D,shadowTex);gl.activeTexture(gl.TEXTURE1)","gl.bindTexture(gl.TEXTURE_2D,fastest?staticTex:shadowTex);gl.activeTexture(gl.TEXTURE1)"),
("let SHADOW=fastest?512:","let SHADOW=fastest?1024:"),
("gl.bindVertexArray(quadVao);gl.drawArrays(gl.TRIANGLES,0,6);gl.bindVertexArray(null);gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);\n}",
 "gl.bindVertexArray(quadVao);gl.drawArrays(gl.TRIANGLES,0,6);gl.bindVertexArray(null);if(window.abl?.vis){gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.clearColor(0,0,0,0);}gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);\n}"),
])
sub('main.js',[("shadowSize(fastest?512:","shadowSize(fastest?1024:")])
sub('render.js',[
(" if(!fastest)staticShadow(drawShadowStatics);else visOnly();"," staticShadow(drawShadowStatics);"),
("  const t=g.tree;if(!t||g.d>2.5)continue;","  const t=null;if(!t||g.d>2.5)continue;"),
])
s=open(P+'ultra.js').read()
a=" let from=post.col;"
assert s.count(a)==1
s=s.replace(a," if(window.abl?.ao){gl.bindFramebuffer(gl.FRAMEBUFFER,post.ao.f);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.clearColor(0,0,0,0);}\n"+a)
a=" }\n pass(progOut"
assert s.count(a)==1
s=s.replace(a," }\n if(window.abl?.bloom){gl.bindFramebuffer(gl.FRAMEBUFFER,post.mips[0].f);gl.clear(gl.COLOR_BUFFER_BIT);}\n pass(progOut")
open(P+'ultra.js','w').write(s)
