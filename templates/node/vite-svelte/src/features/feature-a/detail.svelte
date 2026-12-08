<script lang="ts">
  import { ROUTES } from "@/configs/routes";

  type Props = {
    id: string;
  };

  let { id }: Props = $props();
</script>

<section class="page">
  <header>
    <h1>Feature A detail</h1>
    <p>Route params stay in the thin route file.</p>
  </header>

  <p>Item: <code>{id || "(missing id)"}</code></p>
  <a class="button-link" href={ROUTES.featureA}>Back to list</a>
</section>
