# 提示词与生成链 / Prompts and generation chain

**中文：** 各 `.txt` 文件保存实际提交给内置 image generation 工具的完整提示词；`shared-template.txt` 是后续模板，没有作为本批单独生成任务执行。具体引用图片、缓存来源、检查意见、尺寸及校验值见 [manifest.json](../manifest.json)。已提交的选择见 [选择记录](../SELECTION.md)；H01 v3 待确认。历史提示词保留原文，不改写为事后已选状态。

**English:** Each asset `.txt` contains the exact submitted prompt. `shared-template.txt` is a future-use template, not a separate executed generation. See [manifest.json](../manifest.json) for references, cache origins, review notes, dimensions and hashes, and the [selection record](../SELECTION.md) for choices. H01 v3 remains pending. Historical prompts retain their original wording.

| 顺序 / Order | Prompt | 引用 / References |
| --- | --- | --- |
| 1 | [K02](k02.txt) | 无；建立候选笔触 / None; provisional brushwork |
| 2 | [K01 v1](k01.txt) | K02 |
| 3 | [C01-A](c01-a.txt) | K02 + 仓库原旅者帧表 / repository traveller contact sheet |
| 4 | [C01-B](c01-b.txt) | C01-A：版式、材质、比例；不复用身份 / layout, medium and scale, not identity |
| 5 | [B01](b01.txt) | C01-A + K02 |
| 6 | [K03](k03.txt) | K02 + B01 |
| 7 | [K01 v2](k01-v2.txt) | K01 v1；侧视地形修订 / side-elevation revision |
| 8 | [M01](m01.txt) | K01 v2 + K02 + C01-A；仅材质 / materials only |
| 9 | [H01](h01.txt) | M01 + K02；机制语义来自指南 / semantics from the guide |
| 10 | [D01](d01.txt) | C01-A + K02 |
| 11 | [K01 v3](k01-v3.txt) | K01 v2 + H01；修正罗盘圆环 / correct the compass ring |
| 12 | [H01 v2](h01-v2.txt) | H01 v1；只优化下排第三格侧向水流 / revise only the bottom-third lateral current cell |
| 13 | [H01 v3](h01-v3.txt) | H01 v2；保留方向，修正下方水体与岩床、水潭的连接 / preserve direction and correct the lower streambed/pool connection |

**中文：** K01 v1/v2 的罗盘外观已被 v3/H01 修正。后续不能引用旧版本来定义罗盘结构。图中无字母是有意的；指南要求的 N/E/S/W 应作为清晰文字层单独制作，保持 N 上、E 右、S 下、W 左。

**English:** K01 v3/H01 supersede the earlier compass appearance. Do not use older variants to define its structure. The absence of image lettering is intentional: add clear N/E/S/W text separately, north up, east right, south down and west left.
