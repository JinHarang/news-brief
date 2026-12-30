from pathlib import Path
f=Path("pick2.py"); s=f.read_text(encoding="utf-8")
s=s.replace('''    ok=[c for c in C[g] if c["over"]<=1''','''    if g=="a":   # "앱부터"가 뭉개져 따로 또렷하게 읽힌 문장으로 바꾼다
        new=[]; fx=[(q,sf.read(q,dtype="float32")[0]) for q in sorted((H/"fix").glob("*.wav"))]
        for q,z in fx:
            k=np.flatnonzero(abs(z)>.01); z=z[max(0,k[0]-700):k[-1]+1900]; h=hear([z],sr)[0]
            if err(sc[2][1],h)>=.01 or len(z)/sr>1.88: continue
            for c in C[g]:
                lv=lambda v:np.sqrt(np.mean(v[abs(v)>.01]**2))
                y=z*lv(c["parts"][1])/lv(z); d=c["d"][:2]+[len(y)/sr]
                new.append(dict(n=c["n"]+"+"+q.stem,over=max(a/t[3] for a,t in zip(d,sc)),er=c["er"][:2]+[0.],F=c["F"][:2]+[feats(y,sr,sc[2][1])],parts=c["parts"][:2]+[y],d=d,hs=[]))
        C[g]=new
    ok=[c for c in C[g] if c["over"]<=1''')
s=s.replace('if "--apply" in sys.argv:','if "--apply" in sys.argv:\n    bad=[s[0] for s,h in zip(A,fin) if err(s[1],h)>=.01]\n    if bad: sys.exit(f"완성본 검사 실패, 적용 안 함: {bad}")')
f.write_text(s,encoding="utf-8")
