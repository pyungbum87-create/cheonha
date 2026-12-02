import json
COM="Square image 1024x1024. The character is centered, about 70% of the image height, feet at the same height (about 85% down). Whole body visible with empty space around it, nothing cut off. Pure flat magenta background (#FF00FF), no shadow, no floor, no text. PNG."
STY="same semi-realistic painted style, soft dark outline, warm earthy lighting from the upper left, same camera angle (seen slightly from above, three-quarter view)"
def base(name, ref, desc, role):
    return f"Generate a NEW image (do not return the attached ones). The FIRST attached image is an approved character from the same game: use it ONLY as the reference for {STY} and body proportions. The SECOND attached image is a small soldier of the same army: use it ONLY for the army's color scheme. Do NOT copy their faces, clothes or weapons.\nDraw a NEW {role}: {desc}\nPose: standing still, body turned toward the LOWER RIGHT (three-quarter front view), weapon held ready.\n{COM}"
def key(desc, pose):
    return f"Generate a NEW image (do not return the attached one). Use the attached character as the exact design: same face, hair, armor, colors, weapon, outline, painting style and size. {desc}\nDraw ONE single pose (not a sheet): {pose}\nSame camera angle (seen slightly from above). {COM}"
WALK={"wS":"walking TOWARD the camera (front view), mid-stride, left foot forward.",
 "wE":"walking to the RIGHT (side view), mid-stride, left foot forward.",
 "wNE":"walking AWAY from the camera diagonally toward the UPPER RIGHT (three-quarter back view), mid-stride.",
 "wN":"walking AWAY from the camera (back view), mid-stride."}
WN={"wS":"앞으로 걷기 (화면 아래로)","wE":"오른쪽 걷기","wNE":"오른쪽 위로 걷기","wN":"뒤로 걷기 (화면 위로)"}
def chars(cid, nm, ref, desc, role, ally, extra, cref=None):
    cref = cref or ("m_aspear_ref.png" if ally else "m_espear_ref.png")
    cards=[{"id":cid+"0","t":f"{nm} · 기준 그림 (오른쪽 아래를 보고 서기)","att":[ref,cref],"chat":"새 채팅","p":base(nm,ref,desc,role),"rp":"런팟 키 · 기준"}]
    n=1
    for k in ["wS","wE","wNE","wN"]:
        cards.append({"id":cid+str(n),"t":f"{nm} · {WN[k]} — 1번 결과 첨부","att":[],"chat":"새 채팅","p":key(desc,WALK[k]),"rp":"런팟 키 · 걷기 반복"}); n+=1
    for t,pose,rp in extra:
        cards.append({"id":cid+str(n),"t":f"{nm} · {t} — 1번 결과 첨부","att":[],"chat":"새 채팅","p":key(desc,pose),"rp":rp}); n+=1
    return cards
COMP=[("공격 (가장 세게 친 순간)","attacking toward the LOWER RIGHT at the moment of the hit, weapon fully extended, body leaning into the strike, feet planted.","런팟 키 · 기준→공격→기준"),
 ("맞기","flinching from a hit, body bent backward, head turned away, weapon still in hand, feet planted.","런팟 키 · 기준→맞기→기준"),
 ("쓰러짐","fallen on the ground on his side, eyes closed, weapon dropped beside him. The body lies within the same image area, still seen slightly from above.","런팟 키 · 기준→쓰러짐"),
 ("환호","cheering in victory, weapon raised high above his head with one arm, mouth open shouting, feet planted.","런팟 키 · 기준→환호")]
BOSS=[("공격 (가로 베기 순간)","swinging his two-handed blade horizontally toward the LOWER RIGHT at the moment of the hit, blade fully extended, body twisted, feet planted wide.","런팟 키 · 기준→공격→기준"),
 ("내려찍기 (큰 한 방)","slamming his two-handed blade straight down into the ground in front of him, both hands on the hilt, body crouched low, a few small rock chips flying (no dust cloud, no glow).","런팟 키 · 기준→내려찍기→기준"),
 ("쓰러짐 (무릎 꿇기)","beaten, down on one knee, leaning on his blade stuck in the ground, head lowered, panting (he is NOT dead; he will escape).","런팟 키 · 기준→쓰러짐")]
KANG="a young vanguard general of OUR army, early 30s, tall and lean with wiry muscles. Open-faced iron helmet showing the forehead, with a long CRIMSON tassel on top. Red-brown leather and dark iron lamellar armor with bronze trim (our army colors are RED and BROWN), a short crimson shoulder cape and a crimson waist sash. Weapon: a very long spear (taller than him) with a crimson tassel under the blade. Determined, confident face, clean-shaven."
HAN="a veteran shield general of OUR army, late 50s, average height but very thick and heavy build. Grey hair tied up, short grey beard, weathered face with calm eyes. Heavy dark iron armor, slightly rusty, over a dull RED padded coat, with tan leather straps (our army colors are RED and BROWN). Weapon: a huge RECTANGULAR iron tower shield that covers most of his body (dark iron, riveted rim, a simple bronze mountain emblem, no letters) and a short straight sword. Low, steady stance."
CHEOL="the ENEMY general Cheol-ak, mid 40s, huge and heavy, broad shoulders, much bigger than a normal soldier. Full BLACKENED iron armor with deep NAVY BLUE cloth and dull gold trim (the enemy army colors are NAVY BLUE and black), angular pauldrons, a helmet with ONE tall curved horn on the forehead. Fierce scarred-free face with a thick black beard. Weapon: a very large, wide, heavy two-handed blade (guandao-like broad saber on a short pole). Menacing, but NOT monstrous: a human warlord."
S=[["철악 (적장)","2장 마지막 적장입니다. 1번은 새 채팅에서 덩치 그림을 첨부합니다(그림체·크기 참고용, 디자인은 새로). 1번이 나오면 베파에게 먼저 보여 주세요. 괜찮으면 2~8번은 1번 결과를 첨부해 각각 새 채팅으로 합니다.",chars("c","철악","brute_ref.png",CHEOL,"enemy general (boss)",False,BOSS)],
 ["강철운 (동료 · 창)","2-3에서 구하는 선봉장입니다. 1번은 동료 창병 그림을 첨부합니다(그림체·크기 참고용). 2~9번은 1번 결과를 첨부합니다.",chars("k","강철운","cspear_ref.png",KANG,"ally general (spearman)",True,COMP)],
 ["한태산 (동료 · 방패)","2-5에서 함께 거점을 지키는 노장입니다. 1번은 동료 방패병 그림을 첨부합니다. 2~9번은 1번 결과를 첨부합니다.",chars("h","한태산","cshield_ref.png",HAN,"ally general (shield bearer)",True,COMP)],
]
PROPSTY="Generate a NEW image (do not return the attached one). The attached image is an approved prop from the same game. Use it ONLY as the reference for the semi-realistic painted style, soft dark outline, warm lighting from the upper left and camera angle (seen from above at about 45 degrees). Do NOT copy the attached object."
P=[{"id":"p1","t":"군량 수레 (화면 위쪽으로 가는 모습)","att":["p_cargo.png"],"chat":"새 채팅","p":PROPSTY+"\nDraw a NEW object: an ancient two-wheeled wooden supply cart loaded with tied grain sacks, with a short wooden pull bar at the FRONT. The cart is heading AWAY from the camera (toward the top of the image), so we see its back and top. No horse, no people. Size: about 2.5 times as long as a soldier is tall.\nSquare image 1024x1024, object centered with empty space around it. Pure flat magenta background (#FF00FF), no shadow, no floor, no text. PNG."},
 {"id":"p2","t":"지휘 천막 · 멀쩡함","att":["p_campfire.png"],"chat":"새 채팅","p":PROPSTY+"\nDraw a NEW object: an ancient military COMMAND TENT of the enemy army: a large triangular canvas tent in faded dark NAVY BLUE and black, wooden poles, ropes and stakes, a small black war banner on top (no letters, no symbols). About 2.8 soldiers wide and 1.8 soldiers tall.\nSquare image 1024x1024, the tent centered with its base at about 85% of the image height. Pure flat magenta background (#FF00FF), no shadow, no floor, no text. PNG."},
 {"id":"p3","t":"지휘 천막 · 불탄 뒤 — 2번 결과 첨부","att":[],"chat":"새 채팅","p":"Generate a NEW image (do not return the attached one). Use the attached tent as the exact reference for style, size, camera angle and position.\nDraw the SAME tent after it has burned down: collapsed broken poles, blackened charred canvas scraps, ash and embers on the ground area of the same size and at the same place. NO flames and NO smoke (the game adds them).\nSquare image 1024x1024, same position as the attached image. Pure flat magenta background (#FF00FF), no shadow, no floor, no text. PNG."},
 {"id":"p4","t":"낙석 바위 (3개, 크기 조금씩 다르게)","att":["p_boulders.png"],"chat":"새 채팅","p":PROPSTY+"\nDraw 3 NEW separate falling rocks for a canyon rockfall: irregular grey-brown boulders with sharp broken edges, slightly different shapes and sizes, each about 0.8 soldiers wide. Arranged in a neat row, NOT touching, equal spacing.\nWide image 1536x1024. Pure flat magenta background (#FF00FF), no shadow, no floor, no text. PNG."},
 {"id":"p5","t":"거점 깃발 (우리 군)","att":["p_n_standard.png"],"chat":"새 채팅","p":PROPSTY+"\nDraw a NEW object: a tall wooden flag pole planted in the ground, about 2 soldiers tall, with a worn rectangular war banner of OUR army in deep RED with a bronze-yellow border (no letters, no symbols, plain cloth), hanging from a crossbar, slightly waving. A few stones piled at the base.\nTall image 1024x1536, the pole base at about 90% of the image height. Pure flat magenta background (#FF00FF), no shadow, no floor, no text. PNG."}]

BAEK="a young female strategist-archer of OUR army, late 20s, slim and composed, sharp intelligent eyes. Black hair tied high with a long RED ribbon. A long DARK RED coat over light brown leather scale armor with small bronze ornaments (our army colors are RED and BROWN). Weapon: an elegant recurve bow; a quiver on her back. Calm, confident expression."
YUN="a cavalry general of OUR army, mid 30s, riding a strong dark bay war horse with red-brown barding. He wears red-brown lamellar cavalry armor with bronze trim, a helmet with a tall RED plume, and holds a very long lance with a red pennant. Bold, cheerful face with a short beard. Horse and rider fully visible."
MUK="the ENEMY commander Muk Jin-san, early 50s, very tall and broad, stern and cold. Heavy layered BLACK iron armor with deep NAVY BLUE cloth and silver trim (the enemy army colors are NAVY BLUE and black), a tall helmet with black horsehair crest, long grey-streaked beard. Weapon: a very long heavy spear with a broad blade and a navy tassel. Calm, overwhelming presence. A human general, NOT monstrous."
BOW=[("공격 (활을 쏜 순간)","shooting her bow toward the LOWER RIGHT: the string just released, bow arm extended, NO flying arrow, feet planted.","런팟 키 · 기준→공격→기준"),
 ("맞기","flinching from a hit, body bent backward, head turned away, bow still in hand, feet planted.","런팟 키 · 기준→맞기→기준"),
 ("쓰러짐","fallen on the ground on her side, eyes closed, bow dropped beside her, still seen slightly from above.","런팟 키 · 기준→쓰러짐"),
 ("환호","cheering in victory, bow raised high above her head with one arm, feet planted.","런팟 키 · 기준→환호")]
CAVW={"wS":"galloping TOWARD the camera (front view), mid-gallop.","wE":"galloping to the RIGHT (side view), mid-gallop, all four legs clearly separated.","wNE":"galloping AWAY from the camera diagonally toward the UPPER RIGHT (three-quarter back view), mid-gallop.","wN":"galloping AWAY from the camera (back view), mid-gallop."}
CAV=[("공격 (창으로 찌른 순간)","the rider thrusting his lance toward the LOWER RIGHT at the moment of the hit while the horse charges, lance fully extended.","런팟 키 · 기준→공격→기준"),
 ("맞기","the rider flinching from a hit, leaning back in the saddle, the horse startled with head raised.","런팟 키 · 기준→맞기→기준"),
 ("쓰러짐 (말에서 떨어짐)","the horse standing still with head lowered, the rider fallen on the ground beside it, eyes closed, lance dropped. Everything inside the image.","런팟 키 · 기준→쓰러짐"),
 ("환호","the horse rearing up on its hind legs, the rider raising his lance high and shouting in victory.","런팟 키 · 기준→환호")]
SPR=[("공격 (긴 창 찌르기 순간)","thrusting his long spear toward the LOWER RIGHT at the moment of the hit, spear fully extended, body leaning forward, feet planted wide.","런팟 키 · 기준→공격→기준"),
 ("휩쓸기 (큰 한 방)","sweeping his long spear in a wide low horizontal arc in front of him, body twisted, feet planted wide (no dust cloud, no glow).","런팟 키 · 기준→휩쓸기→기준"),
 ("쓰러짐","fallen to the ground on his back, eyes closed, spear dropped beside him. Everything inside the image.","런팟 키 · 기준→쓰러짐")]
def cav(cid, nm, ref, desc):
    cards=chars(cid,nm,ref,desc,"ally cavalry general",True,CAV,"m_acav_ref.png")
    for c,k in zip(cards[1:5],["wS","wE","wNE","wN"]): c["p"]=key(desc,CAVW[k])
    return cards
S.append(["백서린 (동료 · 궁) — 3장","3-3에서 합류하는 책사이자 궁수입니다. 1번은 동료 창병 그림과 아군 궁병 그림을 첨부합니다. 2~9번은 1번 결과를 첨부합니다.",chars("b","백서린","cspear_ref.png",BAEK,"ally general (archer)",True,BOW,"m_aarcher_ref.png")])
S.append(["윤천익 (동료 · 기병) — 3장","3-6에서 합류하는 기병장입니다. 말까지 그려야 해서 어긋나기 쉬우니, 1번이 나오면 꼭 먼저 보여 주세요. 걷기 4장은 말이 달리는 모습입니다.",cav("y","윤천익","cspear_ref.png",YUN)])
S.append(["묵진산 (적장) — 3장","3-13 결전의 적 만인장입니다. 긴 창을 쓰는 냉정한 장군입니다. 1번은 두목 그림과 적 창병 그림을 첨부합니다.",chars("m","묵진산","chief_ref.png",MUK,"enemy commander (boss)",False,SPR)])

WICH="the ENEMY supreme commander Wi Cheon-geuk, late 50s, tall, lean and regal, cold piercing eyes, long white-streaked black hair and a thin long beard. Ornate BLACK lacquered armor with deep NAVY BLUE silk and gold dragon-scale trim, a long navy cape, a tall winged helmet (the enemy army colors are NAVY BLUE and black). Weapon: a long elegant straight sword (jian) held in one hand. Overwhelming, calm authority. A human general, NOT monstrous."
JIN="a veteran high commander of OUR army, Jin Mu-hyeon, about 60, upright and dignified, neat grey beard, kind but stern eyes. Polished dark iron lamellar armor over a deep RED robe with bronze trim, a red cape (our army colors are RED and BROWN). Weapon: a long straight sword at his side and a command baton in one hand. Calm leader, not a brute."
SWD=[("공격 (칼 베기 순간)","slashing his sword toward the LOWER RIGHT at the moment of the hit, sword arm fully extended, cape flowing, feet planted.","런팟 키 · 기준→공격→기준"),
 ("일섬 (큰 한 방)","a huge two-handed overhead sword strike coming down in front of him, body crouched low, cape flared (no glow, no energy effect).","런팟 키 · 기준→일섬→기준"),
 ("쓰러짐","down on one knee, leaning on his sword stuck in the ground, head lowered, exhausted. Everything inside the image.","런팟 키 · 기준→쓰러짐")]
S.append(["위천극 (적 총사령관) — 4장","4-10과 4-14의 최종 적장입니다. 1번은 두목 그림과 적 창병 그림을 첨부합니다. 1번이 나오면 먼저 보여 주세요.",chars("w","위천극","chief_ref.png",WICH,"enemy supreme commander (final boss)",False,SWD)])
S.append(["진무현 (동료 · 부장) — 4장","3-13 뒤 합류하는 노장 부장입니다. 1번은 동료 방패병 그림과 아군 창병 그림을 첨부합니다.",chars("j","진무현","cshield_ref.png",JIN,"ally high commander",True,COMP)])
S.append(["소품 5장","전부 새 채팅입니다. 2번(멀쩡한 천막)이 나오면 3번(불탄 천막)에 그 결과를 첨부하세요. 불꽃·연기·바퀴 흔들림·깃발 펄럭임·화살비 경고·기병 돌격선은 게임 코드로 만들어서 받지 않습니다.",P])
open('/home/claude/m1/design/req2/data.json','w').write(json.dumps(S,ensure_ascii=False))
print(sum(len(s[2]) for s in S))
