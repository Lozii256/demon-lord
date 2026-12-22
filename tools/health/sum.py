import sys,json,statistics
for name in sys.argv[1:]:
 a=list(map(json.loads,open(name)))
 keys=['frames','barBar','barOpposed','numBar','numNum','buttons','blocked']
 print(name, {k:sum(row['count'][k] for row in a)for k in keys})
 for i in a:print(i['r'],i['speed'],i['width'],*[i['count'][k] for k in keys],i['medianMs'],i['p95Ms'],i['err'])
