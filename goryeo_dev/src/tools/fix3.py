import sys
g=sys.argv[1]; p=f'/home/claude/{g}/src.html'; s=open(p).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(g,a[:70],s.count(a)); s=s.replace(a,b)
# 1) 시작부터 적을 바라보게: 고려(아래쪽)는 뒷모습, 거란(위쪽)은 앞모습
rep("this.face[i] = T.face; this.anim[i] = Math.random() * 3;","this.face[i] = T.face; this.anim[i] = Math.random() * 3; this.vd[i] = T.team === 1 ? 2 : 1; this.fvy[i] = T.team === 1 ? .6 : -.6;")
# 2) 장수 베기 동작: 뒤로 젖혔다가 앞으로 내지르며 칼 궤적
old="at.draw(r, nm, H.x, H.y, .78, fx, H.atkT >= 0 ? (H.atkT < .2 ? -.12 : .1) * fx : 0, H.fl); continue; }"
new="""const [hx, hy] = H.facing, at0 = H.atkT, wind = at0 >= 0 && at0 < .17, strike = at0 >= .17 && at0 < .42, ls = wind ? -6 * Math.sin(at0 / .17 * Math.PI / 2) : strike ? 18 * Math.sin((at0 - .17) / .25 * Math.PI) : 0;
        at.draw(r, nm, H.x + hx * ls, H.y + hy * ls * .7, .78, fx, wind ? -.16 * fx : strike ? .14 * fx * (1 - (at0 - .17) / .25) : 0, H.fl);
        if (strike) { const u = (at0 - .17) / .25, ang = Math.atan2(hy, hx) + (u - .5) * .9 * (hx >= 0 ? 1 : -1); at.draw(r, 'slash', H.x + hx * 20, H.y - 46 + hy * 14, .85 + u * .45, 1, ang, 0, Math.max(0, 1 - u * 1.1)); }
        continue; }"""
rep(old,new)
if g=='guju':
    # 3) 소배압 본진: 보병 뒤를 따라 내려오고, 고려군이 가까우면 직접 싸움
    rep("      } else if (g === this.groups[this.kI]) {","""      } else if (g === this.groups[this.kG]) {
        const inf = this.groups[this.kI], tgt = this.#nearestFoe(g.cx, g.cy, 1), near = tgt && Math.hypot(tgt[0] - g.cx, tgt[1] - g.cy) < 380;
        if (near || this.st.cmdFight) { this.st.cmdFight = true; g.mode = 'melee'; if (tgt) { g.gx = tgt[0]; g.gy = tgt[1]; } }
        else if (this.t > 16 && inf.alive) { g.mode = 'advance'; g.gx = inf.cx; g.gy = inf.cy - 200; }
      } else if (g === this.groups[this.kI]) {""")
open(p,'w').write(s); print('ok',g)
