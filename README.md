# 在场｜回到附近的三屏交互 Demo

手机从停车场与授权车卡进入附近连接；中控处理本车状态与事项；AR-HUD在用户上传的连续道路实景视频上叠加低密度车旁锚点。视频可播放、暂停、定位三段；人工初始化对象后用离线CSRT跟踪，丢失撤标，不把视频车辆当真实用户或将视频车速当共享状态。不是三份社交信息流，不是完整服务端MVP。

当前为React/Vite静态原型，沿用web-db-user模板但未开启Server/Database。`pnpm dev:static`启动开发；`pnpm check`检查类型；`pnpm test`运行状态与静态渲染回归；`pnpm build:static`输出dist/public。托管开发命令已由webdev.config声明，不另起服务。

全部业务数据在内存中，刷新或重置清除。欣赏、非现金credit赠送、交流、挪车及资源请求是独立本地演练；无真实消息、车辆移动、定位配准、AED设备或120服务。三屏共用状态但权限分开，默认人卡与车卡仅自己，短时状态/区位/工具/资源分别控制。

商业评审路线见BUSINESS-MODEL.md，场地SaaS和后续车厂SDK分别说明，报价及收益为待验证假设。BMW Dee的参考事实与设计取舍见DEE-REFERENCE.md；人卡与痛车内容推导见CARD-DESIGN.md；三屏实现见plan.md。研究原图不在仓库；BMW视频不嵌入应用，当前AR使用用户本轮上传视频；主题IP为未授权概念，不发布。

部署、诊断、配置、存储与Checkpoint遵循Webdev指南。`/manus-storage/`由平台提供，不在应用中另建代理；root app.config.ts保留既有durable logoUrl。保存Checkpoint与发布分开。
