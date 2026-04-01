PRD 承诺vs实际状态
三层推荐：Recall → Ranking → Explain	没有 Recall 层，所有 15 个社团全部参与排序，没有候选筛选
AI 语义向量匹配	没有
报名自述生成、面试准备建议	没有

问题5：首页文案与实际数据矛盾
"从 100+ 社团中精准匹配"——实际 15 个。"已有 1,200+ 名新生完成匹配"——虚构数据。在 Demo 中可以理解，但建议改为更诚实的表述，或直接标注"演示数据"。

技术问题
ProfilePanel 的 hover 样式可能在生产构建中失效——hover:${c.bg} 是动态拼接的 Tailwind class，JIT 编译不会扫描到，需要写进 safelist 或改为静态 class。

