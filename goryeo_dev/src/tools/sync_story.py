# shared/story.js 의 CAMPAIGN 표를 모든 게임에 똑같이 넣음
import sys
S=open('/home/claude/shared/story.js').read(); a=S.index('const CAMPAIGN = ['); b=S.index('];\nclass StoryScreen'); blk=S[a:b]
for g in sys.argv[1:]:
    p=f'/home/claude/{g}/src.html'; s=open(p).read(); i=s.index('const CAMPAIGN = ['); j=s.index('];\nclass StoryScreen'); s=s[:i]+blk+s[j:]; open(p,'w').write(s); print(g,'ok')
