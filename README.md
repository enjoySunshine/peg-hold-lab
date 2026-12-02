# peg-hold-lab

钉子固定在 `(0, 0)`，左边的人也通过 `fx: 0, fy: 0` 固定在同一位置。右边的人从 `(70, 24)`、速度 `(0, 0)` 出发；两人之间只有一根绳子，链接参数为 `distance: 24`、`strength: 1`。

节拍器保持关闭，六次推进都手动调用 `simulation.tick()`。衰减沿用 `src/simulation.js` 的库默认值：

- `alphaDecay = 1 - 0.001 ** (1 / 300)`
- `velocityDecay = 0.6`（位置更新仍为 `node.x += node.vx *= 0.6`）

## 第六步记录

- 左边：`(0.0000, 0.0000)`，速度仍为 `(0, 0)`
- 右边：`(22.2824, 7.6397)`
- 两人距离 / 绳长：`23.5557`
- 出发距离：`74.0000`
- 第六步绳长比松弛长度 `24` 短 `0.4443`
- 右边第六步坐标仍满足 `22.2824 / 7.6397 = 70 / 24`，即沿原斜线向钉子移动

## 画面产物

- [`fig.svg`](./fig.svg)：本次要求的第六步矢量图
- [`fig.png`](./fig.png)：同一 SVG 的 2× 栅格图
- [`img/peg-hold-step6.svg`](./img/peg-hold-step6.svg) / [`img/peg-hold-step6.png`](./img/peg-hold-step6.png)：图片目录中的同名副本
- [`scripts/render-peg-rope-step6.mjs`](./scripts/render-peg-rope-step6.mjs)：调用本仓库 `src/` 实跑六步，校验四位小数记录后生成 SVG
- [`test/peg-hold-step6-test.js`](./test/peg-hold-step6-test.js)：锁定第六步坐标、距离、射线比例，以及 SVG 中要求的元素和标签

图中只绘制第六步：原点处的十字钉子、重合的细线出发圆与实心左圆；右侧第六步实心圆 `(22.2824, 7.6397)`；`(70, 24)` 处的右侧出发细线圆；连接当前两人的绳子及绳边标签 `23.5557`。绳边不标注 `24` 或 `74.0000`。

## 复现

```sh
npm ci
npm run render:peg-step6
npm test
npm run lint
```

`npm test` 包含原有引擎测试和新增的第六步场景测试；`npm run lint` 已通过。
