import type { Metadata } from "next";

export const metadata: Metadata = { title: "개인정보 처리방침", robots: { index: false } };

const ROWS = [
  ["수집 항목", "(필수) 실명, 닉네임, 휴대폰 번호, 입금자명, 신청 유형, 선택한 챌린지, 가입 이유, 공감 가치 · (선택) 이메일, 주소, 연금·AI 수업 선택, 습관·약속·제안, SNS 공개·이벤트 활용 동의 여부"],
  ["수집 목적", "2027 멤버십 신청 심사, 입금 확인, 회원 관리, 프로그램 운영과 안내 연락, 중복 신청 방지. 주소는 선물·자료 발송에만 사용"],
  ["보유 기간", "운영진이 확정한 기간 동안 보관 후 파기 (신청 화면에 안내)"],
  ["동의 거부", "동의하지 않으실 수 있으나, 이 경우 멤버십 신청이 어려워요."],
];

export default function PrivacyPage() {
  return (
    <div className="container-m py-10">
      <h1 className="h1">개인정보 처리방침</h1>
      <p className="mt-3 rounded-2xl bg-[#fff7e6] p-4 text-[0.95rem] text-[#7a4b00]">
        이 문서는 <strong>초안</strong>이에요. 실제 신청 접수 전에 운영진이 내용을 확정하고 공지합니다.
      </p>
      <table className="mt-6 w-full border-collapse text-[0.95rem]">
        <tbody>
          {ROWS.map(([k, v]) => (
            <tr key={k} className="border-b border-brand-line">
              <th scope="row" className="w-28 py-4 pr-3 text-left align-top font-bold text-brand">
                {k}
              </th>
              <td className="py-4">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2 className="h3 mt-8">이렇게 보호해요</h2>
      <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-[0.95rem] text-ink-soft">
        <li>신청 정보는 로그인한 운영진만 볼 수 있어요.</li>
        <li>데이터베이스는 외부에서 직접 읽을 수 없도록 접근 권한을 막아 두었어요.</li>
        <li>멤버의 정보를 미사시 운영 목적 외에 사용하거나 다른 곳에 제공하지 않아요.</li>
      </ul>
    </div>
  );
}
