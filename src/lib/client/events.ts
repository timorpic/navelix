/**
 * 浏览器端跨组件事件名。
 *
 * 事件字符串散落在多个组件时，改名或拼写错误不会在编译期暴露；集中在此
 * 供发布方与订阅方共同引用。
 */

/** 工作区实体变更后触发全局刷新。 */
export const WORKSPACE_UPDATED_EVENT = "navelix-workspace-updated";
