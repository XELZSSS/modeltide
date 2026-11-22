import PageContainer from "@/client/components/layout/page-container";
import SuspenseQuery from "@/client/router/suspense-query";
import HomeContent from "./home-content";

export default function HomeView() {
  return (
    <PageContainer>
      <SuspenseQuery>
        <div className="ui-anim-swap">
          <HomeContent />
        </div>
      </SuspenseQuery>
    </PageContainer>
  );
}
