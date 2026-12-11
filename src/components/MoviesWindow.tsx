import { Clapperboard, RotateCw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const MOVIES_URL = "https://7reels.cc/";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function MoviesWindow({ open, onOpenChange }: Props) {
  const [reloads, setReloads] = useState(0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-7xl flex-col gap-0 overflow-hidden border-border bg-card p-0 sm:rounded-xl">
        <DialogHeader className="flex flex-row items-center gap-2 border-b border-border px-4 py-3 text-left">
          <Clapperboard aria-hidden="true" className="size-5 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <DialogTitle>Movies</DialogTitle>
            <DialogDescription className="truncate text-xs">7reels.cc</DialogDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Reload Movies"
            onClick={() => setReloads((value) => value + 1)}
            className="mr-8 shrink-0"
          >
            <RotateCw className="size-4" />
          </Button>
        </DialogHeader>
        <iframe
          key={reloads}
          src={MOVIES_URL}
          title="7reel Movies"
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="min-h-0 w-full flex-1 border-0 bg-background"
        />
      </DialogContent>
    </Dialog>
  );
}
