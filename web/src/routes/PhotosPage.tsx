import { useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toggle } from "@base-ui/react/toggle";
import { selectPhotos, useModel } from "../data";
import { photosRoute } from "../router";
import { SelectionBar } from "../components/SelectionBar";
import { FaceWall } from "../components/FaceWall";
import { PhotoGrid } from "../components/PhotoGrid";
import { Lightbox } from "../components/Lightbox";
import { num } from "../format";

export function PhotosPage() {
  const m = useModel();
  const search = photosRoute.useSearch();
  const navigate = useNavigate({ from: photosRoute.fullPath });

  const people = useMemo(
    () => [...new Set(search.people ?? [])].filter(id => m.personById.has(id)),
    [search.people, m],
  );
  const { withPeople, list } = useMemo(() => selectPhotos(m, people, search.folder), [m, people, search.folder]);

  const setFolder = (folder?: string) => navigate({ search: s => ({ ...s, folder, photo: undefined }) });
  const openPhoto = (photo?: string) => navigate({ search: s => ({ ...s, photo }), replace: !!search.photo && !!photo });

  return (
    <main className="main">
      <ToggleGroup
        className="folders"
        aria-label="Folder"
        value={[search.folder ?? "all"]}
        onValueChange={v => v.length && setFolder(v[0] === "all" ? undefined : v[0])}
      >
        <Toggle value="all" className="folder">All photos<small>{num(withPeople.length)}</small></Toggle>
        {m.index.folders.map(f => (
          <Toggle key={f.id} value={f.id} className="folder">
            {f.name}<small>{num(withPeople.filter(p => p.folder === f.id).length)}</small>
          </Toggle>
        ))}
      </ToggleGroup>

      {people.length > 0 && <SelectionBar people={people} count={list.length} />}
      {people.length === 1 && <FaceWall personId={people[0]} onOpen={openPhoto} />}

      {list.length ? (
        <PhotoGrid photos={list} highlight={people} onOpen={openPhoto} />
      ) : (
        <div className="empty">No photos with all selected people together{search.folder ? " in this folder" : ""}.</div>
      )}

      <Lightbox
        photoId={search.photo}
        list={list}
        highlight={people}
        onNavigate={openPhoto}
        onClose={() => openPhoto(undefined)}
      />
    </main>
  );
}
