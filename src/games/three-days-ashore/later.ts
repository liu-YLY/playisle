import type {
  Accord,
  CouncilMove,
  Response,
  Save,
  StormMove,
} from "./campaign.ts";
import { decadeEndings } from "./decade.ts";
import { thirdEndings } from "./third.ts";
import { secondEndings } from "./second.ts";
import { outcomes } from "./after.ts";
import { truth } from "./weave.ts";
import { epilogues } from "./finale.ts";
import {
  type Campaign,
  councilTurns,
  fuel,
  roundsUsed,
  stormTurns,
} from "./campaign.ts";
import type { Plan } from "./rules.ts";

type Scene = { title: string; text: string };

const approaches: Record<Plan, Scene> = {
  relay: {
    title: "周姐带着上一张副本来了",
    text: "暴雨提前。周姐把带你签名的副本压在桌上，说对岸愿意照旧接应，但要在涨水前定下哪里接人。灯塔已经能叫到她的船。",
  },
  passage: {
    title: "丁师傅认出你画的线",
    text: "昨夜试跑过急件，丁师傅现在肯带一趟撤离船。他用拇指压住实测海图上仅够轻载通过的那段，提醒你还有一个可以发船的窗口。",
  },
  inquiry: {
    title: "调度员拿来了未签收的一页",
    text: "调查通知发出以后，调度员亲自来站里报到。他带了先前没人对照过的签收页，页脚写着一个可以走旧堤进学校的村子。",
  },
  medical: {
    title: "许医师来换转运顺序",
    text: "上次专班交接顺利，许医师把新的床位名单直接交给你。暴雨将至，最早的那一趟船得改接行动不便的人。她在岸上等你的答复。",
  },
  hold: {
    title: "程栖照着你贴的告示来了",
    text: "停航说明上有你承诺的复核时刻，学校的程栖就在那时敲门。她提出走旧堤，把等船的居民分到两间教室。新的出船安排还要等你确认。",
  },
};

const responsesText: Record<Response, Scene> = {
  chain: {
    title: "灯号送到了第二个码头",
    text: "周姐一边收人一边回灯，沈姨逐趟往窗上画记号。临时接力没有跑成正式航班，却在暴雨盖住港口之前让两处码头都有人接应。",
  },
  route: {
    title: "丁师傅把领航旗收了起来",
    text: "最后一艘轻载船按实测内线靠岸。丁师傅把那面旗交给你，附了一页限制条件。他愿继续做领航，但希望下一回各岛都能看见规则。",
  },
  ward: {
    title: "最后一张腕牌也进了病房",
    text: "许医师划掉名单的最后一行，才把其他病患留在原地的理由写出来。专班达成了眼下的目的，她想把它变成不用临时找关系的制度。",
  },
  refuge: {
    title: "旧教室的窗一夜没关",
    text: "港口停止派船，程栖安排居民留在能避雨的地方。有人不满意，也有人把保温壶让给了后到的小孩。她留下了一张谁也没预料到的安置清单。",
  },
};

const councilOpenings: Record<Response, Scene> = {
  chain: {
    title: "周姐替外岛挪来一把椅子",
    text: "接力船第一趟靠岸时没有座位，议事桌也差一点没有外岛的座位。周姐把椅子搬来，问接应点、船方和守塔人今后该分别答应什么。",
  },
  route: {
    title: "丁师傅先把海图铺开",
    text: "试跑成功的消息比限载条件传得快。有人打算明早就恢复客渡。丁师傅没坐下，先把海图里那段仍需观察的水域指给大家看。",
  },
  ward: {
    title: "许医师把名单翻到了背面",
    text: "被专班接走的人都已经登记。许医师指着背面仍在岸上的家庭，说下一次应提前约定床位、领航和排序，省得临到启航才问谁认得谁。",
  },
  refuge: {
    title: "程栖拿着那张安置清单",
    text: "学校里留下了过夜的人，也留下了谁总没赶上出船的记录。程栖按先后叫名字，有人第一次听见自己的岛被排在议事桌的前面。",
  },
};

export const stormEntries: Record<StormMove, Scene> = {
  signal: {
    title: "接应的灯号对上了",
    text: "两短一长刚发出去，对岸就回了一次短闪。周姐答应在旧堤口接船，沈姨把需要回灯的几分钟写在塔窗上。现在可以把接力当成正式交班方案。",
  },
  channel: {
    title: "轻载船从旧石桩外返回",
    text: "丁师傅带船沿内线走了一趟，沿途实测水深。船从雨里返回时，所有人都看见了潮标的位置。你记下这一格油换来的时间与载重条件。",
  },
  lift: {
    title: "名单排到第三张腕牌",
    text: "一格油换了一趟短航。许医师留在绳梯旁辨认患者，接收入病房的时间一一写进背面的腕牌号里。",
  },
  oldRoad: {
    title: "学校给等船的人开了门",
    text: "程栖领你走上旧堤。两名被漏记的人在学校补签，岸上的床位终于和两侧的转移登记对得起来。",
  },
  pilotMeet: {
    title: "丁师傅把参照石画大了",
    text: "丁师傅认出你说的那块参照石，拿旧图当场对了一次。他说此时只能带轻船，但愿意亲自走一趟，把路线画在你可以带回去的那张纸上。",
  },
  triage: {
    title: "许医师把候船的人分成两组",
    text: "医师重排了名单，再把岸上会照看第二组的人写进去。你终于知道第一趟要接谁、有几把可以搬上船的椅子。",
  },
  shelterCheck: {
    title: "旧堤和两间教室都能用",
    text: "程栖点了床位，也亲自走了最容易积水的一截堤。她写下一条夜里可以步行的路线，还托你把东门的灯留亮。",
  },
  crosscheck: {
    title: "两边都认下这份签收表",
    text: "一页在渡运站，一页在接待点。你对着两边的时间和签名补进了两组没登记的人。留档的原件明天能摆到桌面上。",
  },
  settleOil: {
    title: "那根白绳跟着油桶回去了",
    text: "船主把借据上的一格油勾掉，顺手撕下纸角给你。来议事时，只要出示这张纸角，船方就不会再把上次欠账算在新航次里。",
  },
  radio: {
    title: "红门里的第七声",
    text: "铜钥匙插进去只剩半截，门却开了。你敲两下话筒，那头回了六声。第七声很轻，是有人把话筒贴在栏杆上，让你听见水已经拍到石阶。你在图上圈住红门下的系缆环。趁还有一格油，可以接他们回来。",
  },
  trace: {
    title: "每张票都写着同一个终点",
    text: "六笔船资都记在退水码头，可签收页上一个人也没到。收费员终于把票夹翻过来，背面画着盐埠旧栈桥。「公司叫我照收，我以为会有船。」你让他在图上标出候船的石阶。小艇折返要一格油。",
  },
  ferry: {
    title: "第六个人带着一把椅子",
    text: "小艇靠上石阶时，六个修网人依次上船。最后那个老人硬要带走候船椅。「撤站那天，说修完桥还会回来接我们。」周姐在接应簿上添了六行，把椅子搬到议事桌边。",
  },
  flats: {
    title: "第十二分钟才听清",
    text: "沈姨吹了三遍雾号，最远的蛎棚依旧没人出来。你们走到堤后，才听见同一声回响。潮册上填了两个时间，相差十二分钟。把册子带给丁师傅，他也许愿意在海上补那一声。",
  },
  sound: {
    title: "弯道后面的小船",
    text: "雾号响过，石壁背后有船回叫。丁师傅收油等了片刻，一只小舢板贴着船舷滑过。你举黄旗示意，塔窗里有人看见了。把这面旗送上塔，也许沈姨愿意做下一班的眼睛。",
  },
  shareLog: {
    title: "领条背面的约定",
    text: "丁师傅原本不肯解缆。翻到相差十二分钟的那一页，他把潮册塞进衣袋。「我一直以为她在催我。原来堤后听不清。」他在旧领条背面写下接力时刻，答应亲自去开会。",
  },
  shareFlag: {
    title: "窗台上多了一面黄旗",
    text: "沈姨让你把黄旗挂到窗外，自己跑到堤后，回来时鞋里全是沙。「那儿看得见。」她把你的旗收进塔里，答应替进港的船报信，也会在会上讲清这件事。",
  },
  mattress: {
    title: "床沿里的一封回信",
    text: "程栖挑断最后三针。一张纸从棉絮里滑下来，写着「妈，我到九号接你下班」。背面是撕开的值班表，十二个指印，最下面一行被水洇透。",
  },
  cleat: {
    title: "盖子下面的船名",
    text: "铁盖里蜷着一张油纸，包的是半页值班表。丁师傅用指甲刮去锈粉，露出「九号夜渡」。他承认徒弟当年确实移过锚，趸船靠上去，担架才不必过那八尺空隙。",
  },
  spool: {
    title: "第十三次拉绳",
    text: "十二道黑杠后还有一道浅灰的。调度员按住纸卷。「最后一下是我拉的。绳子通到学校，告诉他们替班的人到了。」他撕下粘在卷芯上的半页换班簿。",
  },
  manifest: {
    title: "03:40 到 03:55",
    text: "布条定下换班时刻，铭牌指向九号趸船，拓印补齐十二个手印。停航后的十五分钟，周姐运信，丁师傅搭桥，程栖让十二名陪护轮流回家。那张表上有你母亲的笔迹。她在最底下写着「别替我签名」。",
  },
  locker: {
    title: "九号柜里有一双拖鞋",
    text: "柜门打开，一排布条挂在横杆上，每条都缝着两个时刻。最短的一条只有二十分钟。程栖脱下湿鞋，脚正好滑进那双拖鞋。「家属睡着，我就守着病床。九号是我给他们轮流躺的地方。我怕一上报，明天这儿就得再塞一个病人。」",
  },
  mooring: {
    title: "绳结另一端",
    text: "石灰线下藏着两只锚。新锚落在图上的十字，老锚却向岸偏了八尺。丁师傅拿刀割下老锚上的铭牌。徒弟的名字底下还有一行小字，刻的是他的工号。「我眼睛开始看重影那年，他替我上了工。出事以后，也是他替我挨了罚。」",
  },
  press: {
    title: "十二封没寄出的信",
    text: "铅笔侧着滚过去，方框里浮出十二个指印。你把两岸签收页拼起来，每个指印都正对着一个退件号。周姐从椅子底下拖出票袋。「邮路撤了。我把十二封信一封一封买成了船票。可我要是承认送到了，就得交出谁给谁写信。」",
  },
  standby: {
    title: "雨越过了第一段堤",
    text: "你守着电台，把仍未确定的人数留在醒目的空栏。站里的余油没有动，下一班仍要选择先顾哪一边。",
  },
};

export const councilEntries: Record<CouncilMove, Scene> = {
  captains: {
    title: "船方愿在公约上写名字",
    text: "周姐代表接应船提出，两岸同时交接才会出发。船方愿公开轮值表，但也要知道岸上谁负责把少一人的消息及时传回去。",
  },
  chart: {
    title: "海图把限载画得很清楚",
    text: "丁师傅让主张全面复航的人在海图上指一指回转点。几个人试了都没答对。他拿出实测记录，提出只恢复条件明确的一段内线。",
  },
  doctor: {
    title: "医师念出两列名字",
    text: "许医师把能等的人和当天就得接的人分开念，问学校能否照料前一组。第一次有人在会上确认，医疗专班还需要一道岸上的安排。",
  },
  openLedger: {
    title: "两边的记录一起传阅",
    text: "旧公告和交接原件放在同一张桌上，时间差抄给了每个代表。你请大家留下更正人和见证人，免得下一次只剩一张没有署名的停航纸。",
  },
  caretaker: {
    title: "程栖报了实数",
    text: "程栖当面读出床位、值夜人数和未接到的人。她肯为岸上接待签字，也要求出船前先报人数，不让夜班再空等一回。",
  },
  keeper: {
    title: "帘子后面的人",
    text: "你收起记录姓名的表，阿禾才肯开口。过去十年，每逢涨水，盐埠都得托过路人捎信。她提议每天试呼一次，没人应答就让接应船复核。要把它写进公约，得有接应船代表到席并签字。",
  },
  clerk: {
    title: "账页还在收钱",
    text: "收费员把十年的账页摊到那张空椅上。撤站后，盐埠一直被当作退水码头的一个窗口收钱。把两岸的签收原件和学校接待人数摆到一起，才能让收费站承认收了钱却没派船。",
  },
  shoreVoice: {
    title: "沈姨摊开一张手绘图",
    text: "图上只有一条堤和几排小黑点。沈姨逐一指出站在哪里会漏听警报。「请把最后一户听见的时刻算进去。」她在图角写上自己的值班日期。",
  },
  boatVoice: {
    title: "丁师傅带来两张领条",
    text: "他把船头和岸上的声音画成一长一短的两道线。「隔着石壁，先听见的人得有义务往回报。」他愿意领第一班，也请你把停航条件写明白。",
  },
  repay: {
    title: "旧借据当众结清",
    text: "船主收到补还的油款，把白绳放到桌上。接应船可以讨论下一轮轮值，旧欠账终于从新公约上移开了。",
  },
  vote: {
    title: "先把什么情况下停航写清楚",
    text: "到席的执行方接过纸，把限载、复核和中止条件逐条读给旁听席。确认这些都写进文本以后，他们才把名字签在同一页上。",
  },
  consent: {
    title: "十二支笔，七个名字",
    text: "你把笔放在门外。每个人单独进去，把纸条投进茶罐。七张有名字，五张画着一个开口的圆圈。母亲递出来的是第八支笔，笔帽还没拔。",
  },
  redact: {
    title: "一盒细窄的纸条",
    text: "你让程栖沿着格线裁下姓名。丁师傅把纸条锁在饼干盒里，钥匙交给当事人。周姐问「以后谁信我们值过班？」你指指留下的两列钟点。",
  },
  nightShift: {
    title: "谁来替她睡一觉",
    text: "程栖把钥匙放在桌上。「今天我得回家了。」许医师翻到名单最后，第一次看见了背面写满的换班时间。她把自己的名字填进了头一个空格。",
  },
  apprentice: {
    title: "两支铅笔落在不同的地方",
    text: "徒弟画完就往门口走。丁师傅拽住他的衣袖，把铭牌翻过来。「你替我站了三年船头。那八尺，我自己去量。」徒弟坐回去，把橡皮收进了口袋。",
  },
  receipt: {
    title: "周姐剪下了信封的一角",
    text: "十二枚带编号的信角落在桌上。收件人的名字还在周姐手里。她当着全岛的面承认自己买了空票，问调度员能不能只凭编号查到一封信走了多远。",
  },
  listen: {
    title: "旁听席也讲完了一轮",
    text: "你暂时收起笔，留时间给没上过船的人。他们的经历终于也记进值班簿。主席提醒大家，离封存表决材料又近了一轮。",
  },
};

export const finalScenes: Record<Accord, Scene> = {
  ...epilogues,
  bothLights: truth,
  ...outcomes,
  ...secondEndings,
  ...thirdEndings,
  ...decadeEndings,
  mutual: {
    title: "灯塔外的共同签名",
    text: "两班轮值分给两岸，船方和接待点各留一份签名。下一次大雾来时，两岸先互报人数，接不到确认就留船。这一回没人需要等私人承诺。",
  },
  measured: {
    title: "只在画清的水上复航",
    text: "海图复印件贴到每个码头。首周只开注明载重的内线，试跑数字由领航和岸上各记一份。需要外线的人仍要等，日复一日的随意改告示到此为止。",
  },
  accountable: {
    title: "两份原件放进了公示窗",
    text: "交接凭据和现场复核的结果按同一张表公开。原件以后轮流由两岸保管。议事桌先把自家上一次的失误标出来，再恢复联合复核。",
  },
  essential: {
    title: "床位和船位写在同一张表上",
    text: "每个固定医疗航班都先确认床位和岸上接力。许医师把按关系求助的旧便条收进抽屉，交班只看公示的排序和实际支援能力。",
  },
  beacon: {
    title: "第七声有了回音",
    text: "公约多了一行「每天七点，盐埠试呼」。证人栏只记呼号。第一天轮值，电台那头有人问能不能听见。你刚敲两下，身后六个人已经齐声回答。阿禾在窗外朝你挥了挥手。",
  },
  restitution: {
    title: "班表上失而复得的站名",
    text: "六张退费单和一摞旧票排满了桌子。复航第一天，老人把候船椅搬回盐埠。新刷的站牌下贴着两张纸，一张列发船时刻，一张写着没等到船该去哪里讨回船资。",
  },
  watch: {
    title: "让最后一户听见",
    text: "第一班预警提前了十二分钟。沈姨在值班表上加了一格，专记最远蛎棚的回音。北汊的船还得等雾散，滩头却再也不必靠人挨户敲门。",
  },
  crossing: {
    title: "北汊的第一声",
    text: "领航船只在试过的潮位出港，过弯先鸣号，等到应答再走。那个划舢板的人自愿记下每次回声。岸上的人仍轮流跑腿传信。",
  },
  duet: {
    title: "一长一短，两人同班",
    text: "沈姨和丁师傅把两张领条拼在了一起。谁先看到险情谁发令，另一头负责回报。第一次试班，两人的声音同时挤进电台。停了一拍，丁师傅笑着让她先说。",
  },
  byName: {
    title: "七个人的夜班工资",
    text: "第一张补发单上印着七个名字。负责盖章的人在另外五行打了空框，等本人愿意再来。母亲没有去领钱。晚饭时她把一本存折推给你，里面夹着一张九号夜渡的旧班票。「我留着它，是想记得哪天开始，你不用在病房门口睡了。」",
  },
  byHour: {
    title: "十五分钟的无名渡口",
    text: "公约给每个夜班留下十五分钟交接，按时拨款，旧工钱却因缺署名暂时搁下。九号趸船再靠岸时，周姐敲一下舷板。你母亲从队尾走出来，接过陌生人手里的热水瓶。轮到你在桌上画一个开口的圆圈。",
  },
  respite: {
    title: "第九张床今晚空着",
    text: "学校门口添了一块翻牌，正面写着「我来接班」，背面是「请勿叫醒」。许医师接走头一班。程栖已经走到旧堤尽头，又跑回来把那双拖鞋摆到床下，鞋尖朝外。",
  },
  tandem: {
    title: "八尺之外，两盏船灯",
    text: "第一次双船复测，徒弟在新图上签了自己的名字。丁师傅交回独自领航的牌子，在岸边架好第二架望远镜。天暗时，海上两盏船灯叠在一起。他闭起一只眼，报出了准确的距离。",
  },
  returnPost: {
    title: "寄给空船的第一封信",
    text: "船票上的十二个座位还给了乘客，邮袋有了自己的编号。周姐收到的第一封信上没写寄件人，只有一枚盖过两次的回执。她对着光看了很久，把那枚纸角缝在了船长帽里。",
  },
  deferred: {
    title: "空白签页留给下一次议事",
    text: "有人愿先把现有的临时安排再维持一轮。你把仍无承诺的部分圈出来，留下新的复核时刻。能运行的那几件事已经有了人负责，其余的留待下次补证。",
  },
};

export function stormOpening(save: Save): Scene {
  return approaches[save.plan!];
}

export function stormClose(save: Save): Scene {
  return responsesText[save.response!];
}

export function councilOpening(save: Save): Scene {
  const scene = councilOpenings[save.response!];
  const firstRecall: Record<Plan, string> = {
    relay: "周姐挨个把上次签字的接应人叫到了门口。",
    passage: "上一章的实测图可以和这次的记录摊在一起。",
    inquiry: "调度员把第一次调查的原件也带到了这里。",
    medical: "许医师把第一次专班的排序也送到了会场。",
    hold: "程栖仍留着你在第一次停航时贴的复核告示。",
  };
  return { ...scene, text: scene.text + firstRecall[save.plan!] };
}

export function cargoNote(run: Campaign) {
  const { save, accord: ending } = run;
  const { history, storm, council } = save;
  if (!history.includes("parcel")) return "";
  const privateRoute = history.includes("promise");
  const publicRoute = history.includes("report");
  const located = storm?.includes("radio") || storm?.includes("trace");
  const safe = storm?.includes("ferry");
  if (ending) {
    if (ending === "beacon" || ending === "restitution") return "";
    if (safe)
      return "六人已经回到岸上。候船椅还摆在门口，盐埠下一趟船的时间依旧空着。";
    if (located)
      return "你把六人的位置交给了下一班。暴雨封住了石阶，这一班没能接他们回来。";
    return "那张旧月票一直没人来取。有人在背面的「六人」旁边添了一个问号。";
  }
  if (!save.plan) {
    if (privateRoute)
      return "铜钥匙已收好。修复灯塔能帮你定位红门，也可以等防汛时从旧堤过去。";
    if (publicRoute)
      return "封条已贴。找调度员对时，防汛时就能直接调阅签收页。";
    return history.length === 6
      ? "交班将至，来不及追查票根了。"
      : "去修船棚替阿禾保密，或带停航原始联公开乙七。只能选一种。";
  }
  if (!privateRoute && !publicRoute)
    return "当晚没有追查票根，线索断在了修船棚。";
  if (save.response || storm?.length === stormTurns) {
    if (!safe)
      return located
        ? "位置已确认，暴雨前没赶上接人。"
        : "雨封住了旧路，六人的下落仍待确认。";
    const required = privateRoute
      ? (["keeper", "captains", "vote"] as const)
      : (["clerk", "openLedger", "caretaker"] as const);
    const labels = {
      keeper: "匿名证词",
      captains: "船方代表",
      vote: "签字",
      clerk: "收费账页",
      openLedger: "两岸原件",
      caretaker: "接待人数",
    };
    const missing = required
      .filter((move) => !council?.includes(move))
      .map((move) => labels[move]);
    if (missing.length > councilTurns - roundsUsed(council ?? []))
      return (
        "六人已接回，剩余议事轮次不够。回溯到第一次发言前，依次安排" +
        required.map((id) => labels[id]).join("、") +
        "。"
      );
    return missing.length
      ? "六人已接回。若要为盐埠争取长期安排，还缺" + missing.join("、") + "。"
      : "六人已接回，盐埠提案的材料已经齐了。";
  }
  if (safe) return "六人已上岸，候船椅将带进议事厅。";
  const left = stormTurns - (storm?.length ?? 0);
  if (storm && !fuel(run))
    return "接应艇缺油。回溯到防汛用油前，留一格油接人。";
  if (!located && left < 2)
    return "只剩一轮，来不及定位再派艇。回溯到防汛开始，先找人。";
  if (
    publicRoute &&
    !storm?.includes("crosscheck") &&
    (left < 3 || (!history.includes("audit") && save.plan !== "inquiry"))
  )
    return history.includes("audit")
      ? "回溯到防汛第一轮，依次收齐签收页、核对乙七和派艇。"
      : "查乙七和派艇各要一轮。回溯到第一章，先核对原件，再在防汛第一轮收齐签收页。";
  if (located) return "已确认石阶位置。留下一格油，在第三轮结束前派艇。";
  if (privateRoute) {
    if (
      history.includes("repair") ||
      save.plan === "hold" ||
      save.plan === "inquiry" ||
      storm?.includes("oldRoad")
    )
      return "红门的位置已经确定。带钥匙去开电台，再留一轮派艇。";
    if (left === 2 && storm?.includes("shelterCheck"))
      return "剩两轮，只够开旧堤、用电台报信。若要派艇，回溯到首章改签延长停航。";
    return left === 3
      ? "旧堤还没通。先清点学校、开旧堤道，再用电台报信。若要接人，回溯改签延长停航。"
      : "只够查旧路，来不及开电台。回溯到首章交班，选择延长停航。";
  }
  if (storm?.includes("crosscheck"))
    return "带着签收页去货栈找收费员，最后一轮留给接应艇。";
  return "先收齐签收页，再查乙七。要接到人，第一轮就得拿到签收页。";
}

export function finalAfterword(save: Save) {
  if (save.history.includes("reserve")) {
    return save.storm?.includes("settleOil") || save.council?.includes("repay")
      ? "你把结清的借据夹回值班簿，交给下午接班的人。"
      : "那张借据还夹在值班簿里。下一次议事先要把油款结清。";
  }
  if (save.history.includes("clinic"))
    return "许医师把最早那张补给单压在册底。那晚，冷柜里的药总算保住了。";
  return "";
}
