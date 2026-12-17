<div align="center">

# GPURack3D

## [Explore the 3D data center · 进入 3D 机房 ↗](https://gpurack3d.com/)

**[gpurack3d.com](https://gpurack3d.com/)** · [Compare / 硬件对比](https://gpurack3d.com/specs) · [Power / 功耗](https://gpurack3d.com/calculator) · [VRAM / 显存](https://gpurack3d.com/vram)

[![Walk down the cold aisle of the Rubin NVL8 simulation / Rubin NVL8 模拟机房冷通道](aisle.jpg)](https://gpurack3d.com/)

[English](#english) · [简体中文](#简体中文) · **v0.0.1**

</div>

## English

What does a 1,152-GPU cluster look like from the cold aisle? [Step inside GPURack3D](https://gpurack3d.com/) and find rack R05. Pull out a compute tray, count the eight GPUs, then follow the cables up to the overhead trays. In this simulated layout, eight trays per rack and 18 racks make up the cluster.

| [Inspect a compute rack](https://gpurack3d.com/) | [Read the monitoring wall](https://gpurack3d.com/) |
| --- | --- |
| ![Compute trays and fiber connections](tray.jpg) | ![Simulated monitoring display in the NOC](wall.jpg) |
| Follow the front-panel connections. | Compare simulated power, temperature and utilization. |

The repository includes a bilingual catalog, a guided tour and sizing tools. **Rubin NVL8 is the playable room.** The other 11 entries describe planned labs. The live site may open straight into the room. Run the local preview below to see the catalog in this release.

## 简体中文

[进入 GPURack3D 官网](https://gpurack3d.com/)，沿冷通道找到 R05 机柜，抽出计算托盘，看看 GPU、网口和光纤如何排列。这个教学场景按每个托盘 8 张卡、每柜 8 个托盘、两排共 18 柜搭建，合计 1,152 张 GPU。

第一次参观可以按 **冷通道 → 计算托盘 → 监控大屏** 的顺序走一遍，再用[功耗计算器](https://gpurack3d.com/calculator)估算这 18 个机柜的用电量。机房监控数据为模拟值，计算结果仅供教学参考。

仓库包含双语首页、三站导览和工程工具。12 个场景条目中，**Rubin NVL8 已支持漫游**，其余 11 个为规划场景。官网可能直接进入机房，本地运行可查看本版场景库。

## Controls · 操作

| Key | English | 中文 |
| --- | --- | --- |
| Enter / Esc | Enter or pause | 进入或暂停漫游 |
| W A S D | Walk | 移动 |
| Mouse / V | Look around or toggle drag mode | 转动视角或切换拖拽模式 |
| E | Inspect a tray or use the console | 抽出托盘或操作监控电脑 |
| F / R | Toggle UID light or simulate a fault | 切换定位灯或模拟故障 |

## Local preview · 本地预览

Run from the repository root with Node.js 20+ and a WebGL 2 browser. The 3D room loads Three.js from jsDelivr.

在仓库根目录运行以下命令。建议使用 Node.js 20 及以上版本和支持 WebGL 2 的浏览器，首次加载 3D 机房需要联网获取 Three.js。

```sh
node preview.cjs
```

[Home / 首页](http://127.0.0.1:8790/) · [3D tour / 导览](http://127.0.0.1:8790/rubin?tour=aisle) · [Changelog / 更新日志](http://127.0.0.1:8790/changelog)

If the port is busy, use the URL printed in the terminal. Press Ctrl+C to stop. 如果端口已占用，以终端显示的地址为准。按 Ctrl+C 停止服务。

Independent educational simulation. No NVIDIA affiliation. 本项目为独立教学模拟，与 NVIDIA 无隶属关系。
