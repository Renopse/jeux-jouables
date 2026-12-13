from pptx import Presentation
import math,re,json,collections,sys
SK={'Sherpas':'sherpa','Recrues':'recrue','Recrue':'recrue','Sponsors':'sponsor','Assistance':'assist','Harnais':'harnais','Expérience':'exp','Relais':'relais','Relai':'relais','Polyvalence':'poly'}
p=Presentation(sys.argv[1]); out=[]
vote=collections.defaultdict(collections.Counter)
slides=[]
for si,s in enumerate(p.slides):
    part=s.part
    nums=[];labs=[];traps=[]
    for sh in s.shapes:
        if sh.left is None: continue
        cx=(sh.left+sh.width/2)/12700; cy=(sh.top+sh.height/2)/12700
        if sh.has_text_frame and sh.text_frame.text.strip():
            t=sh.text_frame.text.strip()
            if re.fullmatch(r'\d{1,2}\.?',t):
                col=None
                try:
                    r=sh.text_frame.paragraphs[0].runs[0]; col=str(r.font.color.rgb) if r.font.color and r.font.color.type else None
                except: pass
                nums.append(dict(x=cx,y=cy,v=int(t.rstrip('.')),sherpa=col=='FF0000',rot=sh.rotation))
            elif t in SK: labs.append((cx,cy,SK[t]))
        if sh.shape_type==1 and 'TRAPEZOID' in str(sh.auto_shape_type):
            rid=sh._element.xpath('.//a:blip/@r:embed')
            key=part.related_part(rid[0]).partname if rid else 'solid'
            traps.append((cx,cy,str(key)))
    for (tx,ty,k) in traps:
        for (lx,ly,l) in labs:
            if math.hypot(tx-lx,ty-ly)<12: vote[k][l]+=1
    slides.append((nums,traps))
cmap={k:v.most_common(1)[0][0] for k,v in vote.items()}; cmap['solid']='blanc'
print({k:dict(v) for k,v in vote.items()},file=sys.stderr)
for si,(nums,traps) in enumerate(slides):
    for n in nums: n['L']=[]
    un=0
    for (tx,ty,k) in traps:
        d=min(nums,key=lambda n:math.hypot(tx-n['x'],ty-n['y']))
        dist=math.hypot(tx-d['x'],ty-d['y'])
        d['L'].append((round(math.degrees(math.atan2(ty-d['y'],tx-d['x']))),round(dist),cmap.get(k,'?'+k)))
    for n in nums: n['s']=si+1; out.append(n)
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False)
print(len(out),collections.Counter(len(n['L']) for n in out))
for n in out[:26]: print(n['s'],n['v'],round(n['x']),round(n['y']),n['rot'],sorted(n['L']))
