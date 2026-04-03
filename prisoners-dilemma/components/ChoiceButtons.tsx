"use client";

export type Choice = "cooperate" | "betray";

interface ChoiceButtonsProps {
  onChoice: (c: Choice) => void;
  disabled: boolean;
  selected?: Choice;
}

export function ChoiceButtons({ onChoice, disabled, selected }: ChoiceButtonsProps) {
  return (
    <div className="flex gap-4 justify-center">
      <button
        onClick={() => onChoice("cooperate")}
        disabled={disabled}
        className={`
          flex-1 max-w-[200px] py-4 px-6 rounded-xl font-bold text-lg transition-all
          ${
            selected === "cooperate"
              ? "bg-emerald-600 border-2 border-emerald-400 scale-105 shadow-lg shadow-emerald-900/50"
              : "bg-gray-800 border-2 border-gray-700 hover:border-emerald-600 hover:bg-gray-700"
          }
          disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100
        `}
      >
        <div className="text-2xl mb-1">🤝</div>
        Cooperate
        <div className="text-xs font-normal text-gray-400 mt-1">+3 / +3</div>
      </button>

      <button
        onClick={() => onChoice("betray")}
        disabled={disabled}
        className={`
          flex-1 max-w-[200px] py-4 px-6 rounded-xl font-bold text-lg transition-all
          ${
            selected === "betray"
              ? "bg-red-700 border-2 border-red-400 scale-105 shadow-lg shadow-red-900/50"
              : "bg-gray-800 border-2 border-gray-700 hover:border-red-600 hover:bg-gray-700"
          }
          disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100
        `}
      >
        <div className="text-2xl mb-1">🗡️</div>
        Betray
        <div className="text-xs font-normal text-gray-400 mt-1">+5 / 0</div>
      </button>
    </div>
  );
}
