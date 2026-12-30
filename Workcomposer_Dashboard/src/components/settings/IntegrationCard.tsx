import { ChevronRight } from "lucide-react";

type Props = {
    icon: React.ReactNode;
    title: string;
    description: string;
    connected?: boolean;
    selected?: boolean;
    onClick?: () => void;
};

export default function IntegrationCard({
    icon,
    title,
    description,
    connected = false,
    selected = false,
    onClick,
}: Props) {
    const isConnected = connected === true;

    return (
        <div
            onClick={onClick}
            className={`cursor-pointer rounded-2xl border bg-white dark:bg-[#0F172A] p-4 sm:p-5 shadow-sm transition-all hover:shadow-md ${selected
                    ? "border-blue-500 dark:border-blue-400"
                    : "border-gray-200 dark:border-[#22324D] hover:border-gray-300 dark:hover:border-slate-600"
                }`}
        >
            <div className="flex items-center justify-between gap-3">

                <div className="flex min-w-0 flex-1 items-center gap-3.5">

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1E293B]">
                        {icon}
                    </div>

                    <div className="min-w-0 flex-1">

                        <div className="flex flex-wrap items-center gap-2">

                            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                                {title}
                            </h3>

                            {isConnected && (
                                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/60 px-2.5 py-0.5 text-xs font-medium text-green-700 dark:text-green-300">
                                    <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                                    Connected
                                </span>
                            )}

                        </div>

                        <p className="mt-0.5 text-sm text-gray-500 dark:text-slate-400">
                            {description}
                        </p>

                    </div>

                </div>

                <ChevronRight className="h-5 w-5 shrink-0 text-gray-400" />

            </div>
        </div>
    );
}