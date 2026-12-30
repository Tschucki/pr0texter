<?php

namespace App\Console\Commands;

use App\Support\CanvasAssets;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class DeleteOldImagesCommand extends Command
{
    protected $signature = 'images:delete-old';

    protected $description = 'Delete uploaded images after their configured lifetime';

    public function handle(): void
    {
        $this->info('Starting cleanup of old images...');

        $disk = Storage::disk();
        $files = $disk->files(CanvasAssets::IMAGE_DIRECTORY);
        $threshold = Carbon::now()->subHours(config('canvas.image_ttl_hours'));
        $count = 0;

        foreach ($files as $file) {
            $lastModified = Carbon::createFromTimestamp($disk->lastModified($file));

            if ($lastModified->lt($threshold)) {
                $disk->delete($file);
                $count++;
                $this->info("Deleted: {$file}");
            }
        }

        $this->info("Cleanup complete. {$count} images deleted.");
    }
}
