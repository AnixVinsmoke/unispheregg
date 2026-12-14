import { ToastProvider } from "../components/ui";
import { CommunityWorkspace } from "../components/CommunityWorkspace";

export function CampusPage() {
    return (
        <ToastProvider>
            <a
                href="#campusMain"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[200] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-cobalt focus:text-surface focus:text-sm focus:font-semibold"
            >
                Skip to campus feed
            </a>
            <CommunityWorkspace />
        </ToastProvider>
    );
}
