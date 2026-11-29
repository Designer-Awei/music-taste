# 歌品 music-taste 🎵

粘贴 QQ 音乐歌单分享链接，一键解析你的音乐人格。

- **可视化图表**：Top 歌手、语种分布、发布年代分布、听歌风格雷达
- **歌品人格卡**：4 口味轴 × 16 型人格（广度/语系/年代/情绪），结论全部附数据证据
- **三层输出**：传播卡（图片）/ 叙事档案 / **Agent 记忆块**——可直接粘贴进 Hermes / Codex / DSH 的记忆系统，把音乐画像变成个人 agent 的长期记忆输入
- **歌单导出**：CSV / JSON / TXT，完整歌单纯文本清单

## 页面

| 路径 | 功能 |
|---|---|
| `/` | 主页：解析 + 图表 + 人格卡 + 三层输出 |
| `/skill` | Agent 记忆接入说明 + 提示词模板 |
| `/download` | 完整歌单 TXT 导出（支持 `#id=` 直达） |

## 技术

纯静态单页站，零后端，部署于 GitHub Pages。数据接口：

- 歌单解析：[Meting API](https://github.com/metowolf/MetingAPI)（CORS 开放）
- 歌曲年代：QQ 音乐曲目详情，每批 10 首，隔离 iframe 查询，按 songmid 在本地缓存发行年份。

Meting 接收公开歌单 ID，QQ 音乐接收曲目 ID。统计与画像在浏览器中生成。

## 部署

GitHub Pages 直接部署本仓库（main 分支根目录）。本地调试任意静态服务器即可：

```bash
python3 -m http.server 8000
```

## 免责

人格分析基于启发式规则与公开数据，仅供娱乐，不构成任何心理测评结论。

## 本地验证

在仓库根目录启动静态服务器后，使用已安装 Playwright 和 Chrome 的 Node 环境，运行 `node tests/regression.cjs`。测试默认访问 `http://127.0.0.1:8000`，可通过 `TEST_BASE_URL` 指定其他本地端口。测试使用模拟接口，覆盖失败重试、批量年代、重复曲目、缓存与导出。

[查看性能对照、真实歌单识别结果和移动端截图](qa/report.html)
