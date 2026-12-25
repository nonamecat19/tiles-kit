<script lang="ts">
  let { src }: { src: string } = $props();

  let isBroken = $state(false);
  const check = (photo: HTMLImageElement) => {
    let isLive = true;
    photo.decode().catch(() => {
      if (isLive) isBroken = true;
    });
    return () => {
      isLive = false;
    };
  };
</script>

{#if !isBroken}<img {src} alt="" {@attach check} />{/if}
