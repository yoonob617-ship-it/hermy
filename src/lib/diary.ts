export function buildSuccessDiary(input: { title: string; rawInput: string; shortTermGoal: string; streak: number; proofCount: number }) {
  const headline = `${input.title}를 끝까지 해낸 날`;
  const lesson = "작은 행동도 매일 증명하면 결국 나를 바꾼다.";
  const body = `${input.rawInput || input.title}로 시작한 나는 처음엔 무엇부터 해야 할지 몰랐다. 그래서 거창한 결심 대신 오늘 할 수 있는 가장 작은 행동을 골랐다. 첫날의 나는 결과보다 시작 자체가 어려웠고, 사진 한 장과 짧은 한 줄을 남기는 일도 낯설었다. 그래도 헤르미가 물어본 질문에 답하고, 미션을 나누어 하나씩 해냈다.\n\n힘든 날에는 완벽하게 하지 못했다는 생각이 발목을 잡았다. 그때 나는 실패를 기다리는 대신 가능한 만큼을 기록했다. 전환점은 기록이 쌓이며 내 상태가 달라졌다는 사실을 직접 확인한 순간이었다. 어제의 나와 오늘의 나를 비교하니, 나는 이미 포기하지 않는 사람이 되어 있었다.\n\n마침내 최종 증거를 올리는 순간, 이 목표는 단순한 체크리스트가 아니었다. 처음 고민했던 나에게 보내는 답장이었다. 나는 해냈고, 다음 목표도 같은 방식으로 시작할 수 있다. 숫자로 남은 기록은 ${input.streak}일 연속, 인증 ${input.proofCount}회다. 하지만 가장 큰 숫자는 다시 시작할 수 있다는 나에 대한 믿음이다.`;
  return { headline, body, lesson, stats: { streak: input.streak, proofCount: input.proofCount, title: input.title } };
}
