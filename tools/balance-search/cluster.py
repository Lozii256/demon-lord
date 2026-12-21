"""분산 실행용 진입점. 원래 순위는 보존하고 사전 지정한 후속 시험만 별도로 처리한다."""
from pathlib import Path
import json
import subprocess
import tempfile
import sys
import batch
import score

def main(args):
    plan=batch.PLAN
    follow=plan.get('recheck') if plan['stage']=='holdout' else None
    extra={}
    if follow:
        chosen=follow['selected']
        assert chosen!=plan['selected'] and follow['first']>=plan['holdout']['first']+max(
            plan['holdout']['policy'],plan['holdout']['composition'])
        plan['selected']=chosen
        plan['holdout']['first']=follow['first']
        for name in ['current',chosen]+follow['others']:
            assert name in batch.OPTIONS
            extra[name+'-fresh']=(name,'fresh')
            if name in follow['others']:
                extra[name+'-holdout']=(name,'holdout')
    jobs=batch.jobs()
    assert not (set(jobs)&set(extra))
    if not args:
        print(json.dumps({'job':list(jobs)+list(extra)},separators=(',',':')))
        return
    job,dest=args
    root=Path(dest)
    if job=='collect' or job=='verify':
        if job=='collect':
            (root/'plan.json').write_text(json.dumps(plan,indent=2)+'\n')
        with tempfile.TemporaryDirectory() as temp:
            result=score.main(root,plan['stage'],Path(temp)/'results.json')
        def save_or_check(filename,obj):
            path=root/filename
            if job=='verify':
                score.require(obj==json.loads(path.read_text()),filename+' 불일치')
            else:
                path.write_text(json.dumps(obj,indent=2)+'\n')
        save_or_check('results.json',result)
        if follow:
            risks={}
            for step in ['holdout','fresh']:
                ref=score.read_guards(root,step,'current')
                risks[step]={n:score.risks(ref,score.read_guards(root,step,n)) for n in [chosen]+follow['others']}
            assert result['reports'][1]['guard']==risks['holdout'][chosen]
            save_or_check('guards.json',risks)
    elif job in extra:
        name,step=extra[job]
        path=root/step/name
        path.mkdir(parents=True,exist_ok=True)
        data=subprocess.check_output(['node',batch.HERE/'run.mjs',name,step])
        assert len(data.splitlines())==640
        (path/(step+'.jsonl')).write_bytes(data)
    else:
        batch.execute(job,root)

if __name__=='__main__':
    main(sys.argv[1:])
