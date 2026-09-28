# P1 检查记录 / P1 Verification Record

## P1 最终验收同步 / Final P1 acceptance update

**2026-09-28：** 用户直接确认“P1验收通过”，已记录验收原文并同步 GUIDE、风格规范、选择汇总、manifest 和画册。三份原始选择记录与历次状态保留。 / The user explicitly accepted P1; the confirmation is recorded and reflected in the guide, style bible, selection summary, manifest and gallery. Original submissions and prior states remain preserved.

**命令 / Command:** `python3 /tmp/check-glowworm-p1-acceptance.py`（本轮临时校验脚本 / temporary validation script）。通过：来源与验收记录哈希、P1 已通过状态、13 张图片及提示词未变、115 个本地链接、26 个文本空白检查。 / Passed: source and acceptance hashes, accepted P1 state, thirteen unchanged images and prompts, 115 local links, and 26 text whitespace checks.

**浏览器 / Browser:** 重载后确认标题状态为“P1 已验收通过”，导出摘要保留七项已选结果及验收日期。 / After reload, verified the accepted P1 status and all seven choices with the acceptance date in the export summary.

**范围 / Scope:** 仅文档与画册状态同步；未开始 P2、未修改运行时代码、未运行 Flutter/Dart 测试。 / Documentation and gallery status only; P2 has not started, runtime code is unchanged, and Flutter/Dart tests were not run.

## 第三份选择记录 / Third selection record

**2026-09-28：** H01 v3 已接受，修改意见为“暂无 / None”；P1 最终验收仍待确认。第三份原始记录逐字节保存，前两份记录及其哈希保持不变。 / H01 v3 is accepted with no revision notes; final P1 acceptance remains pending. The third source is preserved byte for byte, and the first two records and hashes remain intact.

**验证命令 / Validation command:** `python3 /tmp/check-glowworm-selection-03.py`（本轮临时校验脚本 / temporary validation script for this turn）。结果：三份记录及状态校验通过、13 张 PNG 与提示词未变、109 个本地链接有效、25 个文本空白检查通过。 / Passed: three source records and selection states, thirteen unchanged PNG hashes and prompts, 109 local links, and 25 text whitespace checks.

**浏览器 / Browser:** 重新加载画册，确认 H01 卡片显示“已接受”，七项选择正确载入，备注为“暂无 / None”，P1 最终验收仍待确认。 / Reloaded the gallery and verified the accepted H01 badge, all seven submitted choices, no revision notes, and pending final P1 acceptance.

**范围 / Scope:** 本轮仅更新选图记录、文档和静态画册；未修改图片或游戏代码，未运行 Flutter/Dart 测试。 / This turn updates selection records, documentation and the static gallery only; no image or game-code changes, and no Flutter/Dart tests run.

## H01 v3 下方水体复查 / H01 v3 lower-water recheck

**2026-09-28：** 13 张 PNG 均完整解码，原有文件哈希保持一致；提示词与参考路径有效；107 个本地链接/锚点有效；第二份选择记录副本与用户原件一致；H01 v3 和 P1 验收仍待确认；文本空白检查通过。浏览器重载后确认 H01 图片指向 v3、下方水流反馈已载入、新版评审选项仍未选择。 / All thirteen PNGs decoded with prior hashes preserved; prompts and references passed; 107 local links/anchors passed; the second submitted record is preserved unchanged; H01 v3 and P1 remain pending; whitespace checks passed. Browser reload confirmed the v3 image, latest feedback and unselected revision review.

**图面检查 / Visual review:** 主流仍向右；下方现在由岩床、短落差与连通水潭组成，替换了分离斜向水带；其余七格的视觉结构保留。运行时推力、碰撞和动画未验证。 / Main flow remains rightward. A visible rock bed, short drop and connected pool replace the disconnected lower ribbon; the other seven visual studies are retained. Runtime force, collision and animation remain unverified.

## 选图与水流修订复查 / Selection and current-revision recheck

**2026-09-28：** H01 v2 已完整解码；共 12 张 PNG 的 SHA-256、实际提示词与参考文件有效；101 个本地链接/锚点有效；原始选图记录副本未改动；C01-A、K01 v3、B01 与 D01 上排的选择范围正确；H01 v2 与 P1 最终验收仍为 false；文本空白检查通过。浏览器重载后确认六项原选择正确载入，新增水流选项仍为空，H01 卡片引用 v2。 / H01 v2 decoded; all twelve PNG hashes, prompts and references passed; 101 local links/anchors passed; the submitted selection copy is unchanged; selected scopes are correct; revision and final P1 acceptance remain false; whitespace checks passed. Browser reload confirmed six submitted values, an empty current-review field and the H01 v2 image source.

**中文：** 下方保留首批 11 张图交付时的命令与结果，是历史执行记录。其中“11 张”和“全部未选择”是当时的断言，不能用于当前 12 张图与已选状态的复查。当前复查使用同样的图片解码、哈希、提示词、路径与空白检查，并核对具体选择范围。

**English:** The commands below preserve the initial eleven-image run. Its eleven-image and all-unselected assertions are historical, not current regression checks. The current run repeats decoding, hash, prompt, path and whitespace checks while validating the submitted selection scopes.

## 首批交付检查 / Initial-delivery checks

**日期 / Date:** 2026-09-28

**结果 / Result:** 11 张图片与选图画册可供评审；用户选择仍待定。 / Eleven images and the review gallery are ready for review; user selection remains pending.

## 文件检查 / File checks

- 11/11 PNG 完整解码成功，全部为 RGB。 / All 11 PNGs decoded successfully as RGB.
- C01-A/B：1448 × 1086；其余 9 张：1672 × 941。 / Character sheets: 1448 × 1086; nine other images: 1672 × 941.
- 图片共 28,135,673 字节（约 26.83 MiB）。 / Total image size: 28,135,673 bytes (about 26.83 MiB).
- 原始缓存与项目副本逐字节相同，SHA-256 已写入 manifest。 / Project copies match cache originals byte for byte; SHA-256 values are in the manifest.
- 每个实际提示词与 manifest 一致；全部参考图片存在。 / Exact prompts match the manifest; all references exist.
- 检查时 84 个本地链接/锚点有效，18 个文本文件通过空白检查。 / At that check, 84 local links/anchors and 18 text-file whitespace checks passed.
- 选择状态全为 false；没有自动冻结 A、B 或风格。 / Every selection flag is false; no character or style was automatically approved.

实际执行命令 1 / Executed command 1:

~~~sh
/Users/rione1/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3 - <<'PY'
from pathlib import Path
from PIL import Image
import hashlib,json
p=Path('art/glowworm-cavern/p1')
m=json.loads((p/'manifest.json').read_text())
for a in m['assets']:
    f=p/a['imageFile']
    with Image.open(f) as im:
        im.verify()
    with Image.open(f) as im:
        im.load()
        a.update(width=im.width,height=im.height,mode=im.mode,format=im.format)
    a['bytes']=f.stat().st_size
    a['sha256']=hashlib.sha256(f.read_bytes()).hexdigest()
    assert (p/a['promptFile']).read_text().strip()==a['prompt'].strip(), a['id']
    for ref in a['references']: assert (p/ref).is_file(),ref
    assert Path(a['source']).read_bytes()==f.read_bytes(),a['id']
    print(a['id'],a['width'],a['height'],a['mode'],a['bytes'])
(p/'manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
print('PASS: 11 PNGs decoded; prompt/reference/cache equality checks passed. Total bytes:',sum(a['bytes'] for a in m['assets']))
PY
~~~

实际执行命令 2 / Executed command 2:

~~~sh
python3 - <<'PY'
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import unquote,urlsplit
import re,json,hashlib,subprocess
root=Path('art/glowworm-cavern/p1')
class Links(HTMLParser):
    def __init__(self): super().__init__(); self.links=[]; self.ids=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        self.links += [a[k] for k in ('src','href') if k in a]
p=Links();p.feed((root/'index.html').read_text());assert len(p.ids)==len(set(p.ids))
count=0
for file in [root/'index.html',*root.rglob('*.md')]:
    links=p.links if file.suffix=='.html' else re.findall(r'\]\(([^)]+)\)',file.read_text())
    for link in links:
        link=link.strip('<>');u=urlsplit(link)
        if u.scheme:continue
        if not u.path:
            assert unquote(u.fragment) in p.ids,link
        else:assert (file.parent/unquote(u.path)).exists(),(file,link)
        count+=1
m=json.loads((root/'manifest.json').read_text())
assert len(m['assets'])==11 and all(not a['selected'] for a in m['assets'])
assert all(hashlib.sha256((root/a['imageFile']).read_bytes()).hexdigest()==a['sha256'] for a in m['assets'])
textfiles=[f for f in root.rglob('*') if f.is_file() and f.suffix!='.png']+[Path('docs/SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md')]
for file in textfiles:
    r=subprocess.run(['git','diff','--no-index','--check','/dev/null',str(file)],capture_output=True,text=True)
    assert r.returncode in (0,1) and not r.stdout and not r.stderr,(file,r.stdout,r.stderr)
print('PASS:',count,'local links/anchors;',len(m['assets']),'PNG hashes;',len(textfiles),'text files whitespace checked; all choices pending.')
print('PNG bytes:',sum(a['bytes'] for a in m['assets']))
PY
~~~

**中文：** 以上命令从仓库根目录执行；第二条中的 `git diff --no-index` 对新文件可能返回 1，检查依据为无空白诊断，不把“存在差异”误判为失败。重跑时文本文件计数会因本检查记录加入而增加。

**English:** Commands ran from the repository root. A no-index diff may return 1 for a new file; no whitespace diagnostics is the pass condition. Reruns count this subsequently added report as another text file.

## 浏览器检查 / Browser checks

使用本地预览命令 / Local preview command:

~~~sh
python3 -m http.server 8766 --bind 127.0.0.1 --directory art/glowworm-cavern/p1
~~~

**中文：** 首次启动被沙箱端口限制阻止；获准后重试成功，仅绑定本机 127.0.0.1。画册也可直接打开本地 index.html，无外部库、字体或网络图片。

**English:** The sandbox initially blocked binding the port; the approved retry succeeded on loopback only. The gallery also uses local relative assets without external libraries, fonts or images.

通过 Codex 内置浏览器实际检查 / Checked through the Codex in-app browser:

1. 场景、A/B 对比与原图入口显示正常。 / Scene cards, matching character comparison and original-image links rendered.
2. 390 CSS 像素宽预览中，户外高差、暖头灯与冷光群区别、大厅轮廓可辨；细丝较弱，记录为后续风险。 / Compact previews retain elevation, different light roles and hall silhouette; fine strands remain a production concern.
3. 宽度切换为 667；测量约 666.99 CSS px，灰度开关生效。 / Width changed to 667, measured about 666.99 CSS px; grayscale worked.
4. 检查发现选项标签缺失，已修复并重载确认 6 个选择控件均有 4 项。 / Missing option tags were found, fixed and verified after reload; six selectors each contain four options.
5. 临时选择 B 后，文字记录正确更新；点击清空后全部恢复待选。 / A temporary B selection updated the note; reset restored all choices to pending.
6. 灰度关闭，预览恢复 390；未保存任何模拟选择为用户决定。 / Grayscale was disabled and preview restored to 390; no test choice was recorded as the user's decision.

## 未验证及后续 / Unverified and later work

**中文：** 本次没有改变 Flutter、Dart、Web 应用或游戏运行时，因此未运行其构建和测试套件。未验证真机灯光、动画、碰撞、传感器、帧率、完整观景时长；画册下载按钮的最终文件保存未进行端到端检查。用户选择、图稿修订、分层生产与 P1 最终验收仍待后续完成。

**English:** No Flutter, Dart, Web application or game-runtime code changed, so their build/test suites were not run. Device lighting, animation, collision, sensors, frame rate and voyage duration remain unverified. The gallery download's final file save was not end-to-end tested. User selection, revisions, layered production and the P1 approval gate remain subsequent work.
