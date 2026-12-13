export default defineNuxtRouteMiddleware((to) => {
  const proto = usePrototypeStore()
  const qScenario = to.query.scenario
  if (qScenario === 'empty' || qScenario === 'full') {
    if (!proto.initialized || proto.scenario !== qScenario) {
      proto.switchScenario(qScenario, true)
    }
    return
  }
  if (!proto.initialized) {
    proto.initScenario()
  }
})
