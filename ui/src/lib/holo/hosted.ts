import { sessionHere } from './connection.ts';
import { gatewayApi } from './gateway.ts';

/** Whether one of `people` uses the website of the server this browser's account is on. There, what
 * you write is theirs at once: both accounts read the same copy. Never in the apps. */
export async function hostedWithMe(people: string[]): Promise<boolean> {
  const session = sessionHere();
  if (!session) return false;
  for (const agent of people) {
    const answer = await gatewayApi.known(session.gateway, agent).catch(() => null);
    if (answer?.hosted) return true;
  }
  return false;
}
