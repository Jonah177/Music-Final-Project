import { ROUND_SECONDS } from "@/lib/config";

export default function VinylTimer({ secondsLeft, spinning }) {
  const progress = secondsLeft / ROUND_SECONDS;

  let timerClass = "vinyl-timer";
  if (secondsLeft <= 10) {
    timerClass = "vinyl-timer urgent";
  }

  let vinylClass = "vinyl";
  if (spinning) {
    vinylClass = "vinyl spinning";
  }

  return (
    <div className={timerClass} style={{ "--progress": progress }} role="timer">
      <div className={vinylClass}>
        <div className="vinyl-label">
          <span>{secondsLeft}</span>
        </div>
      </div>
    </div>
  );
}
