# 在场｜回到附近的三屏交互 Demo

手机从停车场与授权车卡进入附近连接；中控处理本车状态与事项；HUD以现实优先的宽幅分层展示少量情境线索。不是三份社交信息流，不是完整服务端MVP。

当前为React/Vite静态原型，沿用web-db-user模板但未开启Server/Database。`pnpm dev:static`启动开发；`pnpm check`检查类型；`pnpm test`运行状态与静态渲染回归；`pnpm build:static`输出dist/public。托管开发命令已由webdev.config声明，不另起服务。

全部业务数据在内存中，刷新或重置清除。欣赏、非现金credit赠送、交流、挪车及资源请求是独立本地演练；无真实消息、车辆移动、定位配准、AED设备或120服务。三屏共用状态但权限分开，默认人卡与车卡仅自己，短时状态/区位/工具/资源分别控制。

BMW Dee的参考事实与设计取舍见DEE-REFERENCE.md；人卡与痛车内容推导见CARD-DESIGN.md；本轮三屏实现见plan.md。研究原图不在仓库；BMW视频不嵌入公开应用；主题IP为未授权概念，不发布。

部署、诊断、配置、存储与Checkpoint遵循Webdev指南。`/manus-storage/`由平台提供，不在应用中另建代理；root app.config.ts保留既有durable logoUrl。保存Checkpoint与发布分开。
