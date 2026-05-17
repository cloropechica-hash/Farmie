export class TimerSync {
  private serverTime: number = 0;
  private localTime: number = 0;

  sync(serverTimestamp: string) {
    this.serverTime = new Date(serverTimestamp).getTime();
    this.localTime = Date.now();
  }

  getAdjustedTime(): Date {
    const elapsed = Date.now() - this.localTime;
    return new Date(this.serverTime + elapsed);
  }
}
