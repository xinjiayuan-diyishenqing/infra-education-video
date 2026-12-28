# Infra Education · 昇腾与 AI Infra 芯片课

[进入在线放映大厅](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/) · [手机竖屏观看](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=vector-add&vertical=1)

从一行向量加法开始，跟着数据穿过存储和计算单元，再看算子融合与 FlashAttention 如何减少搬运。全系列 8 集，每集 2 分 15 秒，共 18 分钟。每集有横屏、竖屏和同步讲稿。

## 选一集，带着问题看

点击片名从头播放，点击右栏的时间点直接查看对应画面。

| 集数 | 主题 | 暂停想一想 |
| --- | --- | --- |
| 01 | [一行加法代码，芯片内部发生了什么？](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=vector-add&t=0) | [01:27](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=vector-add&t=87)　4 和 6 已经算出来了，为什么核外还读不到？ |
| 02 | [芯片明明算得很快，为什么还要等？](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=double-buffer&t=0) | [01:17](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=double-buffer&t=77)　读入、计算、写回各自在处理哪一块？ |
| 03 | [矩阵乘法为什么要切成小块？](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=matmul&t=0) | [00:59](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=matmul&t=59)　输入切成两半，结果区也会减半吗？ |
| 04 | [达芬奇架构全景](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=davinci&t=0) | [00:43](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=davinci&t=43)　第 4 块数据交给哪一个核？ |
| 05 | [Cube 和 Vector 的分工](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=cube-vector&t=0) | [01:26](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=cube-vector&t=86)　同样减 6，为什么只有右上角归零？ |
| 06 | [AI Core 内部存储层级](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=memory&t=0) | [01:05](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=memory&t=65)　旁边还有空位，为什么 L0C 依然装不下？ |
| 07 | [算子融合与 CV 直通](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=fusion&t=0) | [00:51](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=fusion&t=51)　把中间结果留在片上，可以少搬多少数据？ |
| 08 | [FlashAttention](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=flash-attention&t=0) | [01:17](https://xinjiayuan-diyishenqing.github.io/infra-education-video/video/?episode=flash-attention&t=77)　最大值变了，如何更新之前的分子和分母？ |

## 回看与离线观看

- 想看清某一步，可以暂停后用 `,` 和 `.` 逐帧查看，或设置 A、B 两点循环播放。
- 下载仓库并解压，保留完整的 `video/` 目录，用浏览器打开 [video/index.html](video/index.html)。也可以在每集目录里直接打开 `film.mp4`（横屏）或 `film-vertical.mp4`（竖屏）。
- 画面中的数据路径、结构比例和时间刻度用于讲解原理。实际性能请以对应硬件测量为准。
