"use client";

import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { 
  Send, 
  User, 
  FileText,
  Phone,
  UserCheck
} from "lucide-react";

// Dynamic schema builder: if user is not signed in, "Your Information" is required
const createSponsorshipSchema = (isSignedIn: boolean) => z.object({
  // Beneficiary Personal Information
  applicantName: z.string().min(2, "Beneficiary name must be at least 2 characters"),
  fatherName: z.string().min(2, "Father's name must be at least 2 characters"),
  
  // Contact Information (Beneficiary)
  phone: z.string().min(10, "Please provide a valid phone number"),
  alternatePhone: z.string().optional(),
  
  // Address
  fullAddress: z.string().min(10, "Please provide complete address"),
  
  // Reason for Request
  reasonForRequest: z.string().min(10, "Please briefly explain why they need help"),

  // Submitter's Information (Required when not logged in)
  yourName: z.string().optional(),
  yourPhone: z.string().optional(),
  yourEmail: z.string().optional()
}).superRefine((data, ctx) => {
  if (!isSignedIn) {
    if (!data.yourName || data.yourName.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["yourName"],
        message: "Your full name is required (at least 2 characters)"
      });
    }
    if (!data.yourPhone || data.yourPhone.trim().length < 10) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["yourPhone"],
        message: "Your phone number is required (at least 10 digits)"
      });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (data.yourEmail && data.yourEmail.trim() && !emailRegex.test(data.yourEmail.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["yourEmail"],
        message: "Please enter a valid email address"
      });
    }
  }
});

type SponsorshipRequestFormValues = {
  applicantName: string;
  fatherName: string;
  phone: string;
  alternatePhone?: string;
  fullAddress: string;
  reasonForRequest: string;
  yourName?: string;
  yourPhone?: string;
  yourEmail?: string;
};

interface SponsorshipRequestFormProps {
  onSubmit?: (data: SponsorshipRequestFormValues) => Promise<void>;
  initialData?: Partial<SponsorshipRequestFormValues>;
  isSubmitting?: boolean;
}

export default function SponsorshipRequestForm({ 
  onSubmit, 
  initialData, 
  isSubmitting = false 
}: SponsorshipRequestFormProps) {
  const { isSignedIn, isLoaded, user } = useUser();

  const schema = useMemo(() => createSponsorshipSchema(!!isSignedIn), [isSignedIn]);

  const form = useForm<SponsorshipRequestFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      applicantName: "",
      fatherName: "",
      phone: "",
      alternatePhone: "",
      fullAddress: "",
      reasonForRequest: "",
      yourName: "",
      yourPhone: "",
      yourEmail: "",
      ...initialData
    }
  });

  const handleSubmit = async (data: SponsorshipRequestFormValues) => {
    try {
      if (onSubmit) {
        const payload: SponsorshipRequestFormValues = {
          ...data,
          yourName: data.yourName || user?.fullName || undefined,
          yourEmail: data.yourEmail || user?.primaryEmailAddress?.emailAddress || undefined,
          yourPhone: data.yourPhone || user?.primaryPhoneNumber?.phoneNumber || undefined,
        };
        await onSubmit(payload);
        form.reset();
      }
    } catch (error) {
      console.error('Form submission error:', error);
      toast.error("Failed to submit request. Please try again.");
    }
  };

  return (
    <div className="max-w-lg mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Request for Help
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Fill this simple form to request assistance. Our team will visit you for detailed verification.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Submitter's Information - Required when user isn't logged in, else hidden */}
            {isLoaded && !isSignedIn && (
              <div className="space-y-4 p-4 rounded-xl border border-primary/20 bg-primary/5">
                <div className="flex items-center gap-2 mb-2">
                  <UserCheck className="w-4 h-4 text-primary" />
                  <h3 className="font-medium text-foreground">Your Information</h3>
                </div>
                <p className="text-xs text-muted-foreground">
                  Please provide your contact information so our team can follow up with you regarding this request.
                </p>

                <div>
                  <Label htmlFor="yourName">Your Full Name *</Label>
                  <Input
                    id="yourName"
                    {...form.register("yourName")}
                    placeholder="Enter your full name"
                  />
                  {form.formState.errors.yourName && (
                    <p className="text-sm text-red-500 mt-1">
                      {form.formState.errors.yourName.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="yourPhone">Your Phone Number *</Label>
                  <Input
                    id="yourPhone"
                    type="tel"
                    {...form.register("yourPhone")}
                    placeholder="Enter your 10-digit mobile number"
                  />
                  {form.formState.errors.yourPhone && (
                    <p className="text-sm text-red-500 mt-1">
                      {form.formState.errors.yourPhone.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="yourEmail">Your Email Address (Optional)</Label>
                  <Input
                    id="yourEmail"
                    type="email"
                    {...form.register("yourEmail")}
                    placeholder="name@example.com (optional)"
                  />
                  {form.formState.errors.yourEmail && (
                    <p className="text-sm text-red-500 mt-1">
                      {form.formState.errors.yourEmail.message}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Beneficiary Information */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <User className="w-4 h-4 text-primary" />
                <h3 className="font-medium">Beneficiary's Information</h3>
              </div>
              
              <div>
                <Label htmlFor="applicantName">Beneficiary Full Name *</Label>
                <Input
                  id="applicantName"
                  {...form.register("applicantName")}
                  placeholder="Enter full name"
                />
                {form.formState.errors.applicantName && (
                  <p className="text-sm text-red-500 mt-1">
                    {form.formState.errors.applicantName.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="fatherName">Father's Name *</Label>
                <Input
                  id="fatherName"
                  {...form.register("fatherName")}
                  placeholder="Enter father's name"
                />
                {form.formState.errors.fatherName && (
                  <p className="text-sm text-red-500 mt-1">
                    {form.formState.errors.fatherName.message}
                  </p>
                )}
              </div>
            </div>

            {/* Beneficiary Contact Information */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Phone className="w-4 h-4 text-primary" />
                <h3 className="font-medium">Beneficiary Contact Details</h3>
              </div>
              
              <div>
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  {...form.register("phone")}
                  placeholder="Phone number"
                />
                {form.formState.errors.phone && (
                  <p className="text-sm text-red-500 mt-1">
                    {form.formState.errors.phone.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="alternatePhone">Alternate Phone (Optional)</Label>
                <Input
                  id="alternatePhone"
                  {...form.register("alternatePhone")}
                  placeholder="Another contact number"
                />
              </div>
            </div>

            {/* Address Information */}
            <div className="space-y-4">              
              <div>
                <Label htmlFor="fullAddress">Complete Address *</Label>
                <Textarea
                  id="fullAddress"
                  {...form.register("fullAddress")}
                  placeholder="Complete address including house number, street, area, city"
                  rows={3}
                />
                {form.formState.errors.fullAddress && (
                  <p className="text-sm text-red-500 mt-1">
                    {form.formState.errors.fullAddress.message}
                  </p>
                )}
              </div>
            </div>

            {/* Reason for Request */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-4 h-4 text-primary" />
                <h3 className="font-medium">Why You Need Help</h3>
              </div>
              
              <div>
                <Label htmlFor="reasonForRequest">Please tell us about the beneficiary's situation *</Label>
                <Textarea
                  id="reasonForRequest"
                  {...form.register("reasonForRequest")}
                  placeholder="Briefly explain why they need assistance..."
                  rows={4}
                />
                {form.formState.errors.reasonForRequest && (
                  <p className="text-sm text-red-500 mt-1">
                    {form.formState.errors.reasonForRequest.message}
                  </p>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-4">
              <Button 
                type="submit" 
                disabled={isSubmitting || !isLoaded}
                className="w-full"
              >
                {isSubmitting ? (
                  "Submitting..."
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Submit Request
                  </>
                )}
              </Button>
            </div>

            <div className="text-sm text-muted-foreground text-center space-y-2">
              <p>
                <strong>What happens next?</strong>
              </p>
              <p>
                Our team will contact on given contact information within 2-3 days to schedule a home visit. 
                During the visit, we'll collect detailed information and verify the situation.
              </p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
