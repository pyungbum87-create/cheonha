import sys,re
g=sys.argv[1]; p=f'/home/claude/{g}/src.html'; s=open(p).read()
n=0
for pre in ['gs','ks','gc','kv']:
    a=f"walk: ['{pre}_w1', '{pre}_w2', '{pre}_w3', '{pre}_w4'],"
    if a in s:
        s=s.replace(a,a+f" front: ['{pre}_f1', '{pre}_f2', '{pre}_f3', '{pre}_f4'], back: ['{pre}_b1', '{pre}_b2', '{pre}_b3', '{pre}_b4'],"); n+=s.count(a)
# 서 있을 때도 마지막 위아래 방향 그림 유지, 앞뒤 그림은 좌우 뒤집지 않음
pre="else nm = A.wk[i] ? ((A.vd[i] === 1 && fr.back) ? fr.back : (A.vd[i] === 2 && fr.front) ? fr.front : fr.walk)["
a=s.index(pre); b=s.index("] : fr.idle[0];",a); idx=s[a+len(pre):b]; whole=s[a:b+len("] : fr.idle[0];")]
s=s.replace(whole,f"else {{ const vf = A.vd[i] === 1 ? fr.back : A.vd[i] === 2 ? fr.front : null; nm = A.wk[i] ? (vf || fr.walk)[{idx}] : vf ? vf[1] : fr.idle[0]; if (vf) ns = 1; }}")
# flip 변수: draw 호출의 flip 인자를 ns 로
s=s.replace("const T = TYPES[A.type[i]], fr = T.fr; let nm;","const T = TYPES[A.type[i]], fr = T.fr; let nm, ns = 0;",1)
assert "let nm, ns = 0;" in s, 'nm decl'
s=s.replace("A.face[i] === T.face ? 1 : -1, A.lean[i], A.fl[i]);","ns ? 1 : A.face[i] === T.face ? 1 : -1, A.lean[i], A.fl[i]);")
s=s.replace("i === stage.cmd ? 1.15 : 1, A.face[i] === T.face ? 1 : -1, rot, fl);","i === stage.cmd ? 1.15 : 1, ns ? 1 : A.face[i] === T.face ? 1 : -1, rot, fl);")
# 공격할 땐 옆모습으로
cnt=s.count("this.#faceTo(i, dx);")
s=s.replace("if (d < T.reach + 8) { if (","if (d < T.reach + 8) { A.vd[i] = 0; if (")
open(p,'w').write(s); print(g,'types',n,'faceTo',cnt, s.count('ns ? 1 :'))
