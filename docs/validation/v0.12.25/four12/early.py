"""xz -dc goals.jsonl.xz | python3 early.py -
Limit to actual target reached and exactly two units with range <2.
firstDown is time to first allied death among rounds with such a death.
frontDown includes any recorded death, even when revived afterward.
"""
import collections,csv,fileinput,json,statistics,sys
x=collections.defaultdict(list)
for line in fileinput.input():
    row=json.loads(line)
    x[row['id']].append(row)
out=csv.writer(sys.stdout,lineterminator='\n')
out.writerow(['goal','round','reached','exact_two_melee','wins','wins_before_hand','initial_total_hp_median','first_death_n','first_death_median','both_melee_down','damage_median','unit_damage_median','heal_median'])
for goal,rows in sorted(x.items()):
    if len(rows)!=200:continue
    for number in (17,18,19):
        reached=[w for v in rows for w in v['waves'] if w['r']==number]
        subset=[w for w in reached if w['exact'] and w['front']==2]
        deaths=[w['firstDown'] for w in subset if w['firstDown'] is not None]
        if subset:
            out.writerow([goal,number,len(reached),len(subset),
              sum(w['win'] for w in subset),sum(w['before'] for w in subset),
              statistics.median(w['hp'] for w in subset),len(deaths),
              round(statistics.median(deaths),2) if deaths else '',
              sum(w['frontDown']==2 for w in subset),
              statistics.median(w['damage'] for w in subset),
              statistics.median(w['damage']-w['handDamage'] for w in subset),
              statistics.median(w['heal'] for w in subset)])
