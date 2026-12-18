import React, { useMemo } from 'react';
import { FeaturedDestinationsCarousel } from './FeaturedDestinationsCarousel';
import { useTours } from '../../context/TourContext';

interface DestinationsGridProps {
  onSelectDestination: (dest: string) => void;
  selectedDestination: string;
}

export const DestinationsGrid: React.FC<DestinationsGridProps> = ({
  onSelectDestination,
}) => {
  const { destinations } = useTours();

  const { domesticList, internationalList } = useMemo(() => {
    const all = Object.values(destinations || {}) as any[];
    return {
      domesticList: all.filter((d) => !d?.isInternational),
      internationalList: all.filter((d) => Boolean(d?.isInternational)),
    };
  }, [destinations]);

  return (
    <>
      <FeaturedDestinationsCarousel
        destinationsList={domesticList}
        onSelectDestination={(dest) => onSelectDestination(dest.filterKey || dest.id)}
      />
      <FeaturedDestinationsCarousel
        sectionId="international-destinations-section"
        badgeLabel="INTERNATIONAL DESTINATIONS"
        badgeIcon="globe"
        title="International"
        subtitle="Explore curated international holiday packages and global getaway circuits."
        destinationsList={internationalList}
        onSelectDestination={(dest) => onSelectDestination(dest.filterKey || dest.id)}
      />
    </>
  );
};
